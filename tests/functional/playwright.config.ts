import { defineConfig } from "@playwright/test";

/**
 * Playwright functional tests for Jethro.
 *
 * The functest server uses FUNCTEST_WEB_PORT, resolved from _default_ by
 * devbox.json's init hook unless explicitly overridden. Run tests via ./devbox.
 * See docs/docs/developer/reference/JETHRO_UTILS.md.
 * Each SMS scenario gets its own Jethro instance at /tests/functional/sms/{name}/.
 * Tests assume the database has been loaded with demo data by functest_databases_setup.
 */

const FUNCTEST_HOST = process.env.FUNCTEST_WEB_HOST || "127.0.0.1";
const PORT = process.env.FUNCTEST_WEB_PORT;
if (!PORT) {
  throw new Error("FUNCTEST_WEB_PORT is not set: run via ./devbox (e.g. `./devbox run functests`)");
}
const HOST = `http://${FUNCTEST_HOST}:${PORT}`;

const SMS_SCENARIOS = [
  "sms-bulk",
  // Sends, like sms-bulk, but on its own mock profile: both specs assert on
  // the mock's per-profile lastPost recording and run in parallel.
  "sms-bulk-interactive",
  "sms-sender-options",
  "sms-sender-default",
  "sms-unicode-when-free",
  "sms-unicode-always",
  "sms-unicode-never",
  "sms-admin-history-filters",
  "sms-send-single",
  "sms-schedule-and-cancel",
  "sms-per-recipient-override",
  "sms-opted-out-recipient",
  "sms-url-shortening-preview",
  "sms-failed-send",
  // Zero credit: the statusline warns and blocks Send, and ?call=sms refuses.
  "sms-insufficient-balance",
  // 2 credits: a send needing exactly that may go ahead, one needing more is
  // blocked (SMS_OVERDRAFT_ALLOWED set, but Cellcast offers no overdraft).
  "sms-low-balance",
  // Provider with SmsCapability::OVERDRAFT, zero credit: SMS_OVERDRAFT_ALLOWED
  // on only warns and sends; off blocks Send and refuses ?call=sms.
  "sms-overdraft",
  "sms-overdraft-not-allowed",
  // No mobile number: the statusline says who would be left out, and blocks
  // Send when that is everyone.
  "sms-left-out-recipients",
  // %selected.firstname%: family mode names the selected children.
  "sms-selected-token",
  "sms-partial-failure",
  "sms-cancel-permissions",
  // kidscare (no SMS perms) is refused by every SMS endpoint.
  "sms-permissions",
  "sms-sender-number-registration",
  "sms-2fa",
  // 2FA fails closed: login refused when the gateway rejects the code send,
  // or when conf.php still has a legacy 2FA_SMS_* setting.
  "sms-2fa-gateway-down",
  "sms-2fa-misconfigured",
  // Password reset: emailed link + SMS code (required for every account); wrong codes are
  // counted on the account, not the session.
  "sms-2fa-password-reset",
  "sms-cooloff",
  "sms-messages-page",
  // Restricted staff persona 6pmonly sees only deliveries to persons it may see.
  "sms-restricted-visibility",
  "5centsms-senderid-cache-test",
  "sms-wrong-profile",
  // Brown family members share one mobile: one SMS and one preview row per number.
  "sms-shared-mobile",
  // Default 30s cool-off: 'scheduled' on the Messages page, then 'sent' via polling.
  "sms-scheduled-status",
  // A sent message is polled on to delivered (not left at ✓).
  "sms-delivered-status",
  // The SMS status panel reports the provider's credit balance.
  "sms-status-panel",
];

// Provider-sensitive scenarios (schedule/cancel, cool-off, status lifecycle,
// send failure, opt-outs, sender registration, history) also run against each
// of MATRIX_PROVIDERS: the same spec, with its own <name>-<suffix>.conf and
// mock profile. sms/scenario.ts reads each project's metadata.smsProvider.
const PROVIDER_MATRIX = [
  "sms-schedule-and-cancel",
  "sms-cooloff",
  "sms-scheduled-status",
  "sms-delivered-status",
  "sms-failed-send",
  "sms-opted-out-recipient",
  "sms-sender-number-registration",
  "sms-admin-history-filters",
  "sms-status-panel",
  "sms-insufficient-balance",
];
const MATRIX_PROVIDERS = [
  { suffix: "v5", smsProvider: "5centsmsv5" },
  { suffix: "mobilemessage", smsProvider: "mobilemessage" },
];
 
export default defineConfig({
  testDir: ".",
  // Cancels the scheduled-SMS polling backlog left by previous runs.
  globalSetup: "./global-setup.ts",
  // Releases the one-run-at-a-time lock; fails the run if its DBs were reset mid-run.
  globalTeardown: "./global-teardown.ts",
  // Under the Inspector (--debug / PWDEBUG=1) disable all timeouts so paused
  // PHP breakpoints (Xdebug step-debugging) can't fail the test mid-session.
  timeout: process.env.PWDEBUG ? 0 : 30000,
  fullyParallel: true,
  workers: 8,
  expect: { timeout: process.env.PWDEBUG ? 0 : 10000 },
  use: { browserName: "chromium", baseURL: `${HOST}/`, screenshot: "only-on-failure" },
  projects: [
    ...SMS_SCENARIOS.map((name) => ({
      name,
      use: { baseURL: `${HOST}/tests/functional/sms/${name}/` },
      testMatch: [`sms/${name}.spec.ts`],
      ...(PROVIDER_MATRIX.includes(name) ? { metadata: { smsProvider: "cellcast" } } : {}),
    })),
    ...MATRIX_PROVIDERS.flatMap(({ suffix, smsProvider }) =>
      PROVIDER_MATRIX.map((name) => ({
        name: `${name}-${suffix}`,
        use: { baseURL: `${HOST}/tests/functional/sms/${name}-${suffix}/` },
        testMatch: [`sms/${name}.spec.ts`],
        metadata: { smsProvider },
      })),
    ),
    // The mock answers as the live APIs did: bin/record against the mock,
    // diffed with smsmockserver/recordings/<provider>/actual/. No browser.
    { name: "smsmock-recordings", testMatch: ["smsmock/recordings.spec.ts"] },
    { name: "lookaround", testMatch: ["lookaround/lookaround.spec.ts"] },
    {
      // Member self-registration: emailed activation link -> set password ->
      // logged in. Uses the MailPit capture (email/mailpit-api.ts) and reads the
      // standard demo database, whose settings table supplies the MEMBER_REGO_* values.
      name: "member-rego",
      testMatch: ["members/member-rego.spec.ts"],
      use: { baseURL: `${HOST}/members/` },
    },
    // CSV person importer (#1577) and the CLI `--file` importer; both read the
    // standard demo database.
    { name: "import", testMatch: ["import/import.spec.ts", "import/import-cli.spec.ts"] },
    // System-wide search page (#1571); reads the standard demo database at the root URL.
    { name: "search", testMatch: ["search/mixed-search.spec.ts"] },
    { name: "action-plans", testMatch: ["action-plans/group-rows.spec.ts"] },
    { name: "deletable-rows", testMatch: ["deletable-rows/deletable-rows.spec.ts"] },
    {
      // Members-area regressions (#1173, #1433) and the post-login redirect.
      // The members area lives at /members/ under the shared functest webroot
      // and reads the standard demo database, so no scenario .conf is needed.
      name: "members",
      testMatch: ["members/members.spec.ts"],
      use: { baseURL: `${HOST}/members/` },
    },
    {
      // Staff self-service credential recovery: the forgot-username reminder,
      // and the forgot-password fail-closed path (emailed link → SMS gate →
      // no gateway, so no email-only reset). The successful SMS reset lives in
      // the sms-2fa-password-reset scenario. Shares the standard demo database at
      // the root URL; captured email comes from the `mailpit` service via
      // email/mailpit-api.ts.
      name: "password-reset",
      testMatch: ["email/password-reset.spec.ts"],
    },
    {
      name: "walkthrough",
      testMatch: ["walkthrough/walkthrough.spec.ts"],
      // Served under the /tests/functional/walkthrough/walkthrough/ prefix; the
      // walkthrough.conf scenario (required by the functest conf.php) points
      // the app at the empty jethro_functest_walkthrough database.
      use: { baseURL: `${HOST}/tests/functional/walkthrough/` },
    },
    {
      name: "upgrade_latin1",
      testMatch: ["upgrade/2.40/upgrade_latin1/upgrade_latin1.spec.ts"],
      use: { baseURL: `${HOST}/tests/functional/upgrade/2.40/upgrade_latin1/` },
    },
    {
      name: "upgrade_utf8mb3",
      testMatch: ["upgrade/2.40/upgrade_utf8mb3/upgrade_utf8mb3.spec.ts"],
      use: { baseURL: `${HOST}/tests/functional/upgrade/2.40/upgrade_utf8mb3/` },
    },
    {
      name: "upgrade_latin1_cli",
      testMatch: ["upgrade/2.40/upgrade_latin1_cli/upgrade_latin1_cli.spec.ts"],
      use: { baseURL: `${HOST}/tests/functional/upgrade/2.40/upgrade_latin1_cli/` },
    },
  ],
});

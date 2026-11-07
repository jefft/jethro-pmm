<?php
/**
 * @var string $prefill_username Username to fill in, or '' (User_System::printLogin()).
 */
?>
<!DOCTYPE html>
<html lang="en">
<head>
	<?php
	$GLOBALS['datastarNeeded'] = FALSE; // High-traffic page with no Datastar markup; see docs/docs/developer/reference/datastar.md
	include 'head.template.php';
	?>
</head>
<body id="login">
	<form method="post" id="login-box" class="well">
		<?php
		require_once 'include/size_detector.class.php';
		SizeDetector::printFormFields();
		?>
		<div id="login-header">
			<h1><span>Jethro PMM </span> <?php echo ents(SYSTEM_NAME); ?></h1>
		</div>
		<div id="login-body" class="form-horizontal">
			<noscript>
				<div class="alert"><strong><?php echo _('Error: Javascript is Disabled')?></strong><br /><?php echo _('For Jethro to function correctly you must enable javascript, which is done most simply by lowering the security level your browser uses for this website')?></div>
			</noscript>
			<?php
			dump_messages();
			if (!empty($this->_error)) {
				echo '<div class="alert alert-error">'.$this->_error.'</div>';
			} else {
				echo ' <h3>Control Centre Login</h3>';
			}
			?>
			<div class="control-group">
				<label class="control-label" for="username"><?php echo _('Username')?></label>
				<div class="controls">
					<input type="text" name="username" id="username" placeholder="Username" autocomplete="username"
					value="<?php echo ents($prefill_username); ?>"
					<?php if ($prefill_username === '') echo 'autofocus="autofocus"'; ?>
					/>
				</div>
			</div>
			<div class="control-group">
				<label class="control-label" for="password"><?php echo _('Password')?></label>
				<div class="controls">
					<input type="password" name="password" id="password" autocomplete="current-password"
					<?php if ($prefill_username !== '') echo 'autofocus="autofocus"'; ?>
		   			<?php if (defined('PREFILL_PASSWORD')) echo 'value="'.PREFILL_PASSWORD.'"'; ?>
					placeholder="Password" />
				</div>
			</div>
			<div class="control-group">
				<div class="controls">
					<input type="submit" value="Log In" class="btn" />
					<br />
				</div>
			</div>
			<?php if (ifdef('PASSWORD_RESET_ENABLED', TRUE)) { ?>
			<div class="control-group">
				<div class="controls">
					<a class="clickable" href="<?php echo build_url(Array('forgot_password' => 1)); ?>">Forgot your password?</a><br />
					<a class="clickable" href="<?php echo build_url(Array('forgot_username' => 1)); ?>">Forgot your username?</a>
				</div>
			</div>
			<?php } ?>
		<?php
		if (defined('LOGIN_NOTE') && LOGIN_NOTE) {
			?>
			<div class="control-group">
				<div class="controls">
					<?php echo '<p>'.LOGIN_NOTE.'</p>'; ?>
				</div>
			</div>
			<?php
		}
		if (ifdef('MEMBER_LOGIN_ENABLED') || ifdef('PUBLIC_AREA_ENABLED')) {
			?>
			<hr />
			<?php
		}
		if (ifdef('PUBLIC_AREA_ENABLED')) {
			?>
			<a class="clickable pull-right" href="./public">Public area</a>
			<?php
		}
		if (ifdef('MEMBER_LOGIN_ENABLED')) {
			?>
			<a class="clickable" href="./members">Members area</a>
			<?php
		}

		?>

		</div>
		<div class="a2hs-prompt"><p><b>You can install Jethro on your mobile device!</b></p><p>Click the &nbsp;<img src="<?php echo BASE_URL; ?>/resources/img/safari-share.png" />&nbsp; icon below<br />and scroll down to "add to home screen"</p><i class="icon-arrow-down icon-white"></i></div>
	</form>
</body>
</html>

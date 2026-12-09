<?php
require_once __DIR__ . '/includes/bootstrap.php';

if (current_user()) { header('Location: dashboard.php'); exit; }

/* ---------- Handle the form BEFORE any HTML is output ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $username = trim($_POST['username'] ?? '');
    $email    = strtolower(trim($_POST['email'] ?? ''));
    $password = $_POST['password'] ?? '';
    $confirm  = $_POST['confirm_password'] ?? '';

    // Remember what they typed (never the passwords) so they don't have to retype it
    $_SESSION['old'] = ['username' => $username, 'email' => $email];

    if (strlen($username) < 3 || strlen($username) > 30 || !preg_match('/^[a-zA-Z0-9_. -]+$/', $username)) {
        flash_error('Username must be 3–30 characters and use simple letters, numbers, spaces, dots, underscores or hyphens.');
        header('Location: register.php'); exit;
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) {
        flash_error('Please enter a valid email address.');
        header('Location: register.php'); exit;
    }
    if (strlen($password) < 8) {
        flash_error('Use a password with at least 8 characters.');
        header('Location: register.php'); exit;
    }
    if ($password !== $confirm) {
        flash_error('The passwords do not match.');
        header('Location: register.php'); exit;
    }

    try {
        $stmt = db()->prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)');
        $stmt->execute([$username, $email, password_hash($password, PASSWORD_DEFAULT)]);
        session_regenerate_id(true);
        unset($_SESSION['old']);
        $_SESSION['user_id'] = (int)db()->lastInsertId();
        header('Location: dashboard.php'); exit;
    } catch (PDOException $ex) {
        if ($ex->getCode() === '23000') {
            flash_error('That email is already registered. Try logging in instead.');
        } else {
            error_log($ex->getMessage());
            flash_error('Could not create your account. Check database setup and try again.');
        }
        header('Location: register.php'); exit;
    }
}

$error = $_SESSION['flash_error'] ?? '';
unset($_SESSION['flash_error']);
$old = $_SESSION['old'] ?? [];
unset($_SESSION['old']);
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#080B14">
<title>Create account | DINØX Game Hub</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Rajdhani:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets\css\signup.css">
<link rel="stylesheet" href="assets\css\signup.css">
<script type="importmap">
{ "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
} }
</script>
</head>
<body class="reg">

  <!-- LEFT: cinematic warrior stage (decorative, never receives input) -->
  <section class="stage" id="stage" aria-hidden="true">
    <canvas id="stageCanvas"></canvas>
    <div class="stage-copy">
      <h2>No more Kneeling.</h2>
      <p>Claim your place in the hub.</p>
    </div>
  </section>

  <!-- RIGHT: signup form -->
  <div class="panel-wrap">
    <main class="card">
      <center>
      <header class="logo">
        <img src="assets/gamuhublogo1.jpg" alt="DINØX Logo">
        <div class="logo-name">
          <strong>DINØX</strong>
          <span>GAME HUB</span>
        </div>
        </center>
      </header>

      <h1>Create your account</h1>
      <p class="sub">It takes less than a minute.</p>

      <?php if ($error): ?>
        <div class="alert" role="alert"><span>⚠️</span><span><?= e($error) ?></span></div>
      <?php endif; ?>

      <form id="regForm" action="register.php" method="post" novalidate>
        <?= csrf_field() ?>

        <div class="field">
          <label for="username">Username</label>
          <div class="control">
            <span class="lead">👤</span>
            <input id="username" name="username" type="text" minlength="3" maxlength="30"
                   autocomplete="username" placeholder="Choose a username"
                   value="<?= e($old['username'] ?? '') ?>" required autofocus>
          </div>
          <div class="hint" id="userHint">3–30 characters. Letters, numbers, spaces, dots, _ and -</div>
        </div>

        <div class="field">
          <label for="email">Email address</label>
          <div class="control">
            <span class="lead">✉️</span>
            <input id="email" name="email" type="email" maxlength="190"
                   autocomplete="email" placeholder="you@example.com"
                   value="<?= e($old['email'] ?? '') ?>" required>
          </div>
          <div class="hint" id="emailHint"></div>
        </div>

        <div class="field">
          <label for="password">Password</label>
          <div class="control has-eye">
            <span class="lead">🔑</span>
            <input id="password" name="password" type="password" minlength="8"
                   autocomplete="new-password" placeholder="At least 8 characters" required>
            <button class="eye" type="button" data-target="password" aria-label="Show password">👁️</button>
          </div>
          <div class="meter" id="meter" data-s="0"><span></span><span></span><span></span><span></span></div>
          <div class="hint" id="pwHint">Tip: mix upper &amp; lower case, numbers and symbols.</div>
        </div>

        <div class="field">
          <label for="confirm_password">Confirm password</label>
          <div class="control has-eye">
            <span class="lead">🔁</span>
            <input id="confirm_password" name="confirm_password" type="password" minlength="8"
                   autocomplete="new-password" placeholder="Enter password again" required>
            <button class="eye" type="button" data-target="confirm_password" aria-label="Show password">👁️</button>
          </div>
          <div class="hint" id="matchHint"></div>
        </div>

        <button class="btn-main" id="submitBtn" type="submit">
          <span class="label">Create account</span><span class="arrow">→</span><span class="spin"></span>
        </button>
      </form>

      <p class="switch">Already have an account? <a href="index.php">Log in</a></p>
    </main>
  </div>

<!-- Existing validation script: unchanged -->
<script>
(() => {
  const $ = id => document.getElementById(id);
  const form = $('regForm'), user = $('username'), email = $('email'),
        pw = $('password'), cf = $('confirm_password');

  const mark = (el, ok) => { el.classList.toggle('valid', ok === true); el.classList.toggle('invalid', ok === false); };
  const say = (id, msg, cls) => { const h = $(id); h.textContent = msg; h.className = 'hint ' + (cls || ''); };

  // show / hide password
  document.querySelectorAll('.eye').forEach(btn => btn.addEventListener('click', () => {
    const input = $(btn.dataset.target), show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.textContent = show ? '🙈' : '👁️';
    btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  }));

  const checkUser = () => {
    const v = user.value.trim();
    if (!v) { mark(user, null); return; }
    const ok = v.length >= 3 && v.length <= 30 && /^[a-zA-Z0-9_. -]+$/.test(v);
    mark(user, ok);
    say('userHint', ok ? 'Looks good!' : 'Use 3–30 letters, numbers, spaces, dots, _ or -', ok ? 'good' : 'bad');
  };

  const checkEmail = () => {
    const v = email.value.trim();
    if (!v) { mark(email, null); say('emailHint', ''); return; }
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    mark(email, ok);
    say('emailHint', ok ? '' : 'Enter a valid email address', ok ? '' : 'bad');
  };

  const score = v => {
    let s = 0;
    if (v.length >= 8) s++;
    if (v.length >= 12) s++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
    if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) s++;
    return v.length ? Math.max(1, Math.min(4, s)) : 0;
  };
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];

  const checkPw = () => {
    const v = pw.value, s = score(v);
    $('meter').dataset.s = s;
    if (!v) { mark(pw, null); say('pwHint', 'Tip: mix upper & lower case, numbers and symbols.'); }
    else if (v.length < 8) { mark(pw, false); say('pwHint', 'Needs at least 8 characters', 'bad'); }
    else { mark(pw, true); say('pwHint', labels[s] + ' password', s >= 3 ? 'good' : ''); }
    checkMatch();
  };

  const checkMatch = () => {
    if (!cf.value) { mark(cf, null); say('matchHint', ''); return; }
    const ok = cf.value === pw.value;
    mark(cf, ok);
    say('matchHint', ok ? 'Passwords match' : 'Passwords do not match yet', ok ? 'good' : 'bad');
  };

  user.addEventListener('input', checkUser);
  email.addEventListener('input', checkEmail);
  pw.addEventListener('input', checkPw);
  cf.addEventListener('input', checkMatch);
  [user, email].forEach(i => i.value && i.dispatchEvent(new Event('input')));

  form.addEventListener('submit', e => {
    checkUser(); checkEmail(); checkPw(); checkMatch();
    if (!form.checkValidity() || pw.value !== cf.value || form.querySelector('.invalid')) {
      e.preventDefault();
      (form.querySelector('.invalid') || form.querySelector(':invalid'))?.focus();
      return;
    }
    const btn = $('submitBtn');
    btn.disabled = true; btn.classList.add('loading');
    btn.querySelector('.label').textContent = 'Creating account…';
  });
})();
</script>

<!-- Cinematic scene (loads independently; the form works even if this fails) -->
<script type="module" src="js\signup-scene.js"></script>
</body>
</html>
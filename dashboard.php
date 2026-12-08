<?php
require_once __DIR__ . '/includes/bootstrap.php';
$user = require_login();

$username = (string) ($user['username'] ?? 'Player');
$firstLetter = strtoupper(substr($username, 0, 1));
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#0d0b24">
<title>Game Hub | Player Dashboard</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  :root {
    --bg: #0d0b24;
    --panel: #14123a;
    --panel-2: #1b1848;
    --line: rgba(255,255,255,.08);
    --text: #f4f3ff;
    --muted: #9a97c4;
    --p1: #a22bf6;
    --p2: #6d28d9;
    --accent: #22d3ee;
    --danger: #ff5d73;
    --ok: #34d399;
    --warn: #fbbf24;
    --grad: linear-gradient(135deg, #b83cff, #6d28d9);
    --card: rgba(255,255,255,.06);
    --card-border: rgba(255,255,255,.12);
    --side: 250px;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0; min-height: 100vh; color: var(--text); font-family: Outfit, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    background: radial-gradient(900px 500px at 10% -10%, rgba(162,43,246,.35), transparent 60%),
                radial-gradient(800px 500px at 100% 100%, rgba(109,40,217,.35), transparent 60%), #0a0820;
    overflow-x: hidden;
  }
  a { color: inherit; text-decoration: none; }
  button { font-family: inherit; }

  /* ---------- shell ---------- */
  .shell { display: grid; grid-template-columns: var(--side) 1fr; min-height: 100vh; }

  /* ---------- sidebar ---------- */
  .sidebar {
    position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; padding: 22px 16px;
    background: rgba(20,18,58,.75); backdrop-filter: blur(14px); border-right: 1px solid var(--line); z-index: 40;
  }
  .brand { display: flex; align-items: center; gap: 12px; padding: 4px 8px 22px; font-size: 1.35rem; font-weight: 700; }
  .brand-icon { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; font-size: 1.2rem; background: var(--grad); box-shadow: 0 8px 22px rgba(162,43,246,.5); }
  .brand b { color: var(--accent); font-weight: 700; }
  .nav { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
  .nav a, .nav button {
    display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 12px; border: 0; cursor: pointer;
    font-size: .92rem; font-weight: 500; color: var(--muted); background: transparent; text-align: left; width: 100%;
    transition: background .2s, color .2s;
  }
  .nav a:hover, .nav button:hover { background: rgba(255,255,255,.06); color: var(--text); }
  .nav a.active { color: #fff; background: var(--grad); box-shadow: 0 10px 26px rgba(162,43,246,.45); }
  .nav .ico { width: 20px; text-align: center; font-size: 1.05rem; }
  .nav .soon { margin-left: auto; font-size: .58rem; padding: 3px 7px; border-radius: 99px; background: rgba(251,191,36,.18); color: var(--warn); font-weight: 700; letter-spacing: .06em; }
  .side-promo {
    margin-top: auto; padding: 16px; border-radius: 18px; position: relative; overflow: hidden;
    background: linear-gradient(135deg, #7c2cf0, #3b1d8f); border: 1px solid var(--card-border);
  }
  .side-promo strong { display: block; font-size: .95rem; margin-bottom: 4px; }
  .side-promo p { margin: 0 0 10px; font-size: .78rem; color: #d8cffc; line-height: 1.5; }
  .side-promo a { display: inline-block; padding: 7px 14px; border-radius: 10px; font-size: .78rem; font-weight: 700; background: rgba(255,255,255,.18); }
  .side-promo .big { position: absolute; right: -6px; bottom: -10px; font-size: 3.6rem; opacity: .9; }

  /* ---------- content ---------- */
  .content { min-width: 0; padding: 0 clamp(16px, 3vw, 34px) 36px; }

  .topbar {
    position: sticky; top: 0; z-index: 30; display: flex; align-items: center; gap: 14px; padding: 16px 0;
    background: linear-gradient(#0a0820 60%, transparent);
  }
  .menu-btn { display: none; width: 42px; height: 42px; border-radius: 12px; border: 1px solid var(--line); background: var(--panel); color: var(--text); font-size: 1.2rem; cursor: pointer; }
  .spin-btn {
    display: inline-flex; align-items: center; gap: 10px; padding: 8px 18px 8px 10px; border-radius: 12px; border: 0; color: #fff; cursor: pointer;
    font-weight: 600; font-size: .85rem; background: var(--grad); box-shadow: 0 10px 24px rgba(162,43,246,.45);
  }
  .spin-btn i { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-style: normal; background: conic-gradient(#fbbf24, #22d3ee, #a22bf6, #fbbf24); font-size: .9rem; }
  .search {
    flex: 1; max-width: 360px; display: flex; align-items: center; gap: 10px; padding: 0 14px; height: 44px; border-radius: 12px;
    background: var(--panel); border: 1px solid var(--line);
  }
  .search input { flex: 1; min-width: 0; background: none; border: 0; outline: none; color: var(--text); font: inherit; font-size: .88rem; }
  .search input::placeholder { color: var(--muted); }
  .search:focus-within { border-color: rgba(162,43,246,.7); box-shadow: 0 0 0 4px rgba(162,43,246,.18); }
  .top-right { margin-left: auto; display: flex; align-items: center; gap: 14px; }
  .icon-btn { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: transparent; border: 0; color: var(--muted); cursor: pointer; font-size: 1.1rem; }
  .icon-btn:hover { background: rgba(255,255,255,.07); color: var(--text); }
  .profile { display: flex; align-items: center; gap: 10px; }
  .avatar { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; background: var(--grad); border: 2px solid rgba(255,255,255,.25); }
  .profile-info { display: flex; flex-direction: column; line-height: 1.2; max-width: 150px; }
  .profile-info strong { font-size: .9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .profile-info small { font-size: .7rem; color: var(--muted); }

  /* ---------- hero banner ---------- */
  .hero {
    position: relative; min-height: 300px; border-radius: 22px; overflow: hidden; display: flex; align-items: center;
    padding: clamp(24px, 4vw, 48px); border: 1px solid var(--line); box-shadow: 0 30px 70px rgba(0,0,0,.5);
    background:
      radial-gradient(500px 280px at 78% 30%, rgba(255,140,40,.75), transparent 65%),
      radial-gradient(420px 260px at 95% 90%, rgba(255,60,60,.55), transparent 65%),
      radial-gradient(520px 300px at 20% 100%, rgba(162,43,246,.5), transparent 70%),
      linear-gradient(120deg, #120a2e, #2b0f4a 50%, #4a1530);
    animation: rise .6s cubic-bezier(.2,.8,.2,1) both;
  }
  @keyframes rise { from { opacity: 0; transform: translateY(16px); } }
  .hero::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(10,8,32,.85), transparent 65%); pointer-events: none; }
  .hero-emoji { position: absolute; right: clamp(20px, 6vw, 80px); top: 50%; transform: translateY(-50%); font-size: clamp(7rem, 16vw, 12rem); filter: drop-shadow(0 20px 40px rgba(0,0,0,.6)); animation: float 5s ease-in-out infinite; z-index: 1; }
  @keyframes float { 50% { transform: translateY(calc(-50% - 12px)) rotate(-3deg); } }
  .hero-logo {
    position: absolute; right: clamp(20px, 4vw, 50px); bottom: 20px; z-index: 2; text-align: right; font-weight: 800; line-height: .9;
    font-size: clamp(1.6rem, 4vw, 2.8rem); letter-spacing: .02em; text-transform: uppercase;
    -webkit-text-stroke: 1px rgba(255,255,255,.7); color: rgba(255,255,255,.08); text-shadow: 0 6px 24px rgba(0,0,0,.6);
  }
  .hero-body { position: relative; z-index: 2; max-width: 440px; }
  .live { display: inline-flex; align-items: center; gap: 7px; padding: 5px 12px; border-radius: 7px; font-size: .74rem; font-weight: 700; background: #ef2b3c; }
  .live .dot { width: 7px; height: 7px; border-radius: 50%; background: #fff; animation: blink 1.4s infinite; }
  @keyframes blink { 50% { opacity: .3; } }
  .hero small { display: block; margin: 20px 0 4px; font-size: .78rem; color: #d3cff7; letter-spacing: .08em; }
  .hero h1 { margin: 0; font-size: clamp(1.7rem, 3.6vw, 2.6rem); font-weight: 800; letter-spacing: .02em; text-transform: uppercase; }
  .hero .greet { margin: 12px 0 0; color: #d3cff7; font-size: .9rem; }
  .hero .by { display: flex; align-items: center; gap: 8px; margin-top: 10px; font-size: .78rem; color: #cfcaf7; font-weight: 600; letter-spacing: .06em; }
  .hero .by i { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: .65rem; background: var(--grad); }
  .btn-watch {
    display: inline-flex; align-items: center; gap: 10px; margin-top: 24px; padding: 12px 34px; border-radius: 12px; color: #fff; font-weight: 700; font-size: .9rem;
    background: var(--grad); border: 1px solid rgba(255,255,255,.25); box-shadow: 0 12px 30px rgba(162,43,246,.55); transition: transform .15s, box-shadow .15s;
    transform: skewX(-8deg);
  }
  .btn-watch > * { display: inline-block; transform: skewX(8deg); }
  .btn-watch:hover { transform: skewX(-8deg) translateY(-2px); box-shadow: 0 16px 36px rgba(162,43,246,.7); }

  /* ---------- toolbar ---------- */
  .library { margin-top: 28px; scroll-margin-top: 90px; }
  .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
  .tabs { display: flex; gap: 6px; border-bottom: 1px solid var(--line); }
  .tab { padding: 10px 16px; font-size: .82rem; font-weight: 500; color: var(--muted); background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; margin-bottom: -1px; }
  .tab:hover { color: var(--text); }
  .tab.active { color: #fff; border-color: var(--p1); font-weight: 600; }
  .tool-right { display: flex; align-items: center; gap: 10px; }
  .pill { padding: 10px 16px; border-radius: 10px; font-size: .78rem; color: var(--muted); background: var(--panel); border: 1px solid var(--line); }
  .btn-add { padding: 10px 18px; border-radius: 10px; font-size: .8rem; font-weight: 600; color: #fff; border: 0; background: var(--grad); box-shadow: 0 8px 20px rgba(162,43,246,.4); cursor: default; }

  /* ---------- game cards ---------- */
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 18px; margin-top: 20px; }
  .game-card {
    position: relative; min-height: 190px; padding: 14px; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden;
    border-radius: 20px; border: 1px solid rgba(255,255,255,.14);
    -webkit-mask: radial-gradient(circle 12px at 50% 0, transparent 98%, #000) top / 100% 51% no-repeat, linear-gradient(#000, #000) bottom / 100% 50.5% no-repeat;
    mask: radial-gradient(circle 12px at 50% 0, transparent 98%, #000) top / 100% 51% no-repeat, linear-gradient(#000, #000) bottom / 100% 50.5% no-repeat;
    transition: transform .25s, filter .25s;
  }
  .game-card:hover { transform: translateY(-6px); filter: brightness(1.08); }
  .game-card.fighting { background: linear-gradient(145deg, #5b21d6, #a22bf6 55%, #22d3ee); }
  .game-card.zombie   { background: linear-gradient(145deg, #0f3d2e, #1f7a4d 55%, #84cc16); }
  .game-card.more     { background: repeating-linear-gradient(45deg, rgba(255,255,255,.03) 0 12px, rgba(255,255,255,.07) 12px 24px); border: 1px dashed rgba(255,255,255,.25); }
  .game-card::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(circle at 80% 15%, rgba(255,255,255,.22), transparent 55%); }
  .players { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 8px; font-size: .72rem; font-weight: 600; background: rgba(10,8,32,.45); backdrop-filter: blur(6px); z-index: 2; }
  .card-emoji { position: absolute; right: 8px; top: 34px; font-size: 5.2rem; filter: drop-shadow(0 14px 18px rgba(0,0,0,.45)); transition: transform .3s; z-index: 1; }
  .game-card:hover .card-emoji { transform: scale(1.1) rotate(-6deg); }
  .card-bottom { position: relative; z-index: 2; }
  .card-bottom h3 { margin: 0 0 10px; font-size: 1.15rem; font-weight: 700; line-height: 1.2; max-width: 8em; }
  .card-play {
    display: inline-block; padding: 7px 22px; border-radius: 10px; font-size: .8rem; font-weight: 700; color: #fff; transform: skewX(-8deg);
    background: linear-gradient(135deg, #b83cff, #7c2cf0); border: 1px solid rgba(255,255,255,.35); box-shadow: 0 6px 16px rgba(0,0,0,.35);
  }
  .card-play > * { display: inline-block; transform: skewX(8deg); }
  .card-play.locked { background: rgba(10,8,32,.55); color: var(--warn); border-color: rgba(251,191,36,.4); cursor: not-allowed; }
  .badge-soon { position: absolute; top: 12px; right: 12px; z-index: 3; padding: 4px 10px; border-radius: 99px; font-size: .6rem; font-weight: 800; letter-spacing: .1em; color: #1a1400; background: var(--warn); }
  .empty { display: none; margin-top: 24px; padding: 30px; text-align: center; color: var(--muted); border: 1px dashed var(--line); border-radius: 16px; }

  /* ---------- section title ---------- */
  .sec-title { display: flex; align-items: center; justify-content: space-between; margin: 36px 0 0; font-size: 1.05rem; font-weight: 600; }
  .sec-title span { display: flex; align-items: center; gap: 10px; }
  .arrows { display: flex; gap: 8px; }
  .arrows i { width: 32px; height: 32px; display: grid; place-items: center; border-radius: 9px; font-style: normal; background: var(--panel); border: 1px solid var(--line); color: var(--muted); }

  /* ---------- developer ---------- */
  .dev {
    margin-top: 40px; display: grid; grid-template-columns: auto 1fr; gap: 28px; align-items: center;
    padding: clamp(22px, 4vw, 36px); border-radius: 22px; position: relative; overflow: hidden;
    background: linear-gradient(135deg, rgba(34,211,238,.1), rgba(162,43,246,.22)); border: 1px solid var(--line);
  }
  .dev-avatar { width: 100px; height: 100px; border-radius: 28px; display: grid; place-items: center; font-size: 2.6rem; font-weight: 800; background: var(--grad); box-shadow: 0 18px 44px rgba(162,43,246,.5); }
  .dev-kicker { margin: 0 0 6px; font-size: .7rem; font-weight: 700; letter-spacing: .2em; color: var(--accent); }
  .dev-info h3 { margin: 0; font-size: clamp(1.4rem, 3vw, 1.9rem); }
  .dev-role { margin: 4px 0 12px; color: var(--muted); font-size: .9rem; }
  .dev-bio { margin: 0 0 16px; max-width: 620px; color: #d6d6ec; line-height: 1.7; font-size: .93rem; }
  .skills, .socials { display: flex; flex-wrap: wrap; gap: 8px; }
  .skills { margin-bottom: 18px; }
  .skill { padding: 6px 12px; border-radius: 99px; font-size: .72rem; font-weight: 600; background: rgba(255,255,255,.08); border: 1px solid var(--card-border); }
  .social { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 12px; font-size: .82rem; font-weight: 500; background: var(--card); border: 1px solid var(--card-border); transition: transform .15s, border-color .2s, background .2s; }
  .social:hover { transform: translateY(-2px); border-color: rgba(34,211,238,.6); background: rgba(34,211,238,.1); }

  .footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-top: 30px; padding-top: 22px; border-top: 1px solid var(--line); font-size: .72rem; letter-spacing: .1em; color: var(--muted); }
  .footer span:first-child { font-weight: 700; color: var(--text); }

  /* ---------- logout / delete popup ---------- */
  .modal[hidden], .toast[hidden] { display: none; }
  .modal { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; padding: 20px; background: rgba(5,5,14,.7); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); animation: fade .2s ease both; }
  @keyframes fade { from { opacity: 0; } }
  .modal-box { width: 100%; max-width: 430px; max-height: 92vh; overflow-y: auto; padding: 30px 28px 26px; border-radius: 24px; background: #15123a; border: 1px solid var(--card-border); box-shadow: 0 30px 80px rgba(0,0,0,.6); text-align: center; animation: pop .25s cubic-bezier(.2,.9,.3,1.2) both; }
  @keyframes pop { from { opacity: 0; transform: scale(.9) translateY(10px); } }
  .modal-icon { width: 64px; height: 64px; margin: 0 auto 14px; border-radius: 20px; display: grid; place-items: center; font-size: 2rem; background: var(--grad); box-shadow: 0 14px 34px rgba(162,43,246,.5); }
  .modal-box h3 { margin: 0 0 6px; font-size: 1.4rem; }
  .modal-text { margin: 0 0 22px; color: var(--muted); font-size: .95rem; }
  .modal-actions { display: flex; gap: 10px; }
  .m-btn { flex: 1; padding: 13px 16px; border-radius: 12px; cursor: pointer; font: inherit; font-weight: 700; font-size: .88rem; color: #fff; border: 1px solid transparent; transition: transform .15s, opacity .2s, background .2s; }
  .m-btn:hover:not(:disabled) { transform: translateY(-2px); }
  .m-btn.ghost { background: var(--card); border-color: var(--card-border); }
  .m-btn.primary { background: var(--grad); box-shadow: 0 10px 26px rgba(162,43,246,.4); }
  .m-btn.danger { width: 100%; margin-top: 12px; background: var(--danger); box-shadow: 0 10px 26px rgba(255,93,115,.35); }
  .m-btn:disabled { opacity: .4; cursor: not-allowed; }
  .danger-zone { margin-top: 22px; padding: 16px; border-radius: 16px; text-align: left; background: rgba(255,93,115,.08); border: 1px solid rgba(255,93,115,.35); }
  .danger-title { margin: 0 0 6px; font-weight: 700; color: #ffc2cb; font-size: .92rem; }
  .danger-text { margin: 0 0 12px; font-size: .8rem; line-height: 1.55; color: #e9b8c0; }
  .danger-label { display: block; margin-bottom: 6px; font-size: .78rem; color: #e9b8c0; }
  .danger-zone input { width: 100%; padding: 11px 12px; font: inherit; color: var(--text); letter-spacing: .1em; background: rgba(8,8,20,.6); border: 1px solid rgba(255,93,115,.4); border-radius: 10px; outline: none; }
  .danger-zone input:focus { border-color: var(--danger); box-shadow: 0 0 0 4px rgba(255,93,115,.2); }
  .toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 110; padding: 12px 18px; border-radius: 12px; font-size: .88rem; color: #ffc2cb; background: #2a1018; border: 1px solid rgba(255,93,115,.5); box-shadow: 0 14px 40px rgba(0,0,0,.5); }

  .scrim { display: none; }

  /* ---------- responsive ---------- */
  @media (max-width: 960px) {
    .shell { grid-template-columns: 1fr; }
    .sidebar { position: fixed; left: 0; top: 0; width: var(--side); transform: translateX(-102%); transition: transform .25s; }
    body.nav-open .sidebar { transform: none; }
    body.nav-open .scrim { display: block; position: fixed; inset: 0; z-index: 35; background: rgba(5,5,14,.6); }
    .menu-btn { display: grid; place-items: center; }
  }
  @media (max-width: 720px) {
    .spin-btn span { display: none; }
    .spin-btn { padding: 8px; }
    .profile-info { display: none; }
    .hero-emoji { opacity: .35; }
    .hero-logo { display: none; }
    .dev { grid-template-columns: 1fr; text-align: center; justify-items: center; }
    .skills, .socials { justify-content: center; }
    .tool-right { display: none; }
    .footer { flex-direction: column; text-align: center; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
    html { scroll-behavior: auto; }
  }
</style>
</head>
<body>

<div class="shell">

  <!-- ============ SIDEBAR ============ -->
  <aside class="sidebar" id="sidebar">
    <a class="brand" href="dashboard.php">
      <span class="brand-icon">🎮</span>
      <span>Game<b>Hub</b></span>
    </a>

    <nav class="nav">
      <a href="dashboard.php" class="active"><span class="ico">▦</span> Dashboard</a>
      <a href="#games"><span class="ico">🎮</span> Games</a>
      <a href="#games" data-jump="soon"><span class="ico">🧟</span> Zombie Survival <em class="soon">SOON</em></a>
      <a href="#developer"><span class="ico">👨‍💻</span> Developer</a>
      <button type="button" id="openLogoutSide"><span class="ico">↪</span> Logout</button>
    </nav>

    <div class="side-promo">
      <strong>New games coming!</strong>
      <p>More adventures are on the way. Stay tuned.</p>
      <a href="#games">Explore</a>
      <span class="big">🏆</span>
    </div>
  </aside>
  <div class="scrim" id="scrim"></div>

  <!-- ============ CONTENT ============ -->
  <div class="content">

    <header class="topbar">
      <button class="menu-btn" id="menuBtn" type="button" aria-label="Open menu">☰</button>
      <button class="spin-btn" type="button"><i>🎯</i><span>Free Spin</span></button>
      <label class="search">
        <span style="color:var(--muted)">🔍</span>
        <input type="search" id="gameSearch" placeholder="Search games..." autocomplete="off">
      </label>

      <div class="top-right">
        <button class="icon-btn" type="button" aria-label="Notifications">🔔</button>
        <div class="profile">
          <div class="avatar"><?= e($firstLetter) ?></div>
          <div class="profile-info">
            <strong><?= e($username) ?></strong>
            <small>Player</small>
          </div>
        </div>
        <form action="logout.php" method="post" style="margin:0">
          <?= csrf_field() ?>
          <button class="icon-btn" type="button" id="openLogout" aria-label="Logout" title="Logout">↪</button>
        </form>
      </div>
    </header>

    <!-- HERO -->
    <section class="hero">
      <div class="hero-body">
        <span class="live"><span class="dot"></span> Ready to Play</span>
        <small>GAME HUB · FEATURED</small>
        <h1>Neon Arena</h1>
        <div class="by"><i>⚔</i> FIGHT TO WIN</div>
        <p class="greet" id="greeting"></p>
        <a class="btn-watch" href="games/fighting-game/Neon%20Areana%20game/index2.html"><span>Play Now</span></a>
      </div>
      <div class="hero-emoji" aria-hidden="true">⚔️</div>
      <div class="hero-logo" aria-hidden="true">Neon<br>Arena</div>
    </section>

    <!-- LIBRARY -->
    <section class="library" id="games">
      <div class="toolbar">
        <div class="tabs" role="tablist">
          <button class="tab active" data-filter="all" type="button">All</button>
          <button class="tab" data-filter="play" type="button">Playable</button>
          <button class="tab" data-filter="soon" type="button">Coming Soon</button>
        </div>
        <div class="tool-right">
          <span class="pill">2 games · 1 playable</span>
          <span class="btn-add">+ More soon</span>

        </div>
      </div>

      <div class="grid" id="grid">

        <a class="game-card fighting" data-status="play" data-name="neon arena fighting arena"
           href="games/fighting-game/Neon%20Areana%20game/index2.html">
          <span class="players">👥 2P</span>
          <span class="card-emoji">⚔️</span>
          <div class="card-bottom">
            <h3>Fighting Arena</h3>
            <span class="card-play"><span>Play</span></span>
          </div>
        </a>

        <div class="game-card zombie" data-status="soon" data-name="zombie survival">
          <span class="badge-soon">COMING SOON</span>
          <span class="players">👥 1P</span>
          <span class="card-emoji">🧟</span>
          <div class="card-bottom">
            <h3>Zombie Survival</h3>
            <span class="card-play locked"><span>🔒 In dev</span></span>
          </div>
        </div>

        <div class="game-card more" data-status="soon" data-name="more games new">
          <span class="players">✦ New</span>
          <span class="card-emoji" style="opacity:.5">🎲</span>
          <div class="card-bottom">
            <h3>More games soon</h3>
            <span class="card-play locked"><span>Stay tuned</span></span>
          </div>
        </div>

      </div>
      <div class="empty" id="empty">No games match your search.</div>
    </section>

    <div class="sec-title">
      <span>🔥 Most Popular Game</span>
      <div class="arrows"><i>‹</i><i>›</i></div>
    </div>
    <div class="grid" style="margin-top:16px">
      <a class="game-card fighting" href="games/fighting-game/Neon%20Areana%20game/index2.html">
        <span class="players">👥 2P</span>
        <span class="card-emoji">⚔️</span>
        <div class="card-bottom">
          <h3>Neon Arena</h3>
          <span class="card-play"><span>Play</span></span>
        </div>
      </a>
    </div>

    <!-- DEVELOPER -->
    <section class="dev" id="developer">
      <div class="dev-avatar" aria-hidden="true">G</div>

      <div class="dev-info">
        <p class="dev-kicker">MEET THE DEVELOPER</p>
        <h3>Gavisha Dilneth</h3>
        <p class="dev-role">Web &amp; Game Developer</p>

        <p class="dev-bio">
          Hi, I'm Gavisha, the developer behind Game Hub. I love building games and
          web experiences that are fun to play and nice to look at. Game Hub started
          as a way to bring my projects together in one place, and it keeps growing
          with every new game I build.
        </p>

        <div class="skills">
          <span class="skill">HTML</span>
          <span class="skill">CSS</span>
          <span class="skill">JavaScript</span>
          <span class="skill">PHP</span>
          <span class="skill">MySQL</span>
        </div>

        <div class="socials">
          <a class="social" href="https://github.com/gavishadilneth2011" target="_blank" rel="noopener noreferrer">💻 GitHub</a>
          <a class="social" href="https://www.linkedin.com/in/gavisha-dilneth-924803428/?lipi=urn%3Ali%3Apage%3Ad_flagship3_profile_view_base_contact_details%3BC9GSR24ORJ6RKJL0elCxFw%3D%3D" target="_blank" rel="noopener noreferrer">🔗 LinkedIn</a>
          <a class="social" href="mailto:gavishadilneth5@gmail.com">✉️ Email me</a>
        </div>
      </div>
    </section>

    <footer class="footer">
      <span>🎮 GAME HUB</span>
      <span>BUILT FOR PLAYERS. DESIGNED FOR ADVENTURE.</span>
      <span>© <?= date('Y') ?> Gavisha Dilneth</span>
    </footer>

  </div>
</div>

<!-- LOGOUT / DELETE POPUP -->
<div class="modal" id="logoutModal" hidden>
  <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <div class="modal-icon">👋</div>
    <h3 id="modalTitle">Leaving so soon?</h3>
    <p class="modal-text">Are you sure you want to log out of Game Hub?</p>

    <form action="logout.php" method="post" id="logoutForm">
      <?= csrf_field() ?>

      <div class="modal-actions">
        <button type="button" class="m-btn ghost" id="cancelLogout">Stay</button>
        <button type="submit" name="action" value="logout" class="m-btn primary">Yes, log out</button>
      </div>

      <div class="danger-zone">
        <p class="danger-title">⚠️ Delete my account</p>
        <p class="danger-text">
          This permanently removes your account from our database.
          You will not be able to log in again unless you create a new account.
        </p>
        <label for="confirmText" class="danger-label">Type <b>DELETE</b> to confirm</label>
        <input id="confirmText" name="confirm_text" type="text" autocomplete="off" placeholder="DELETE">
        <button type="submit" name="action" value="delete" class="m-btn danger" id="deleteBtn" disabled>
          Delete account &amp; log out
        </button>
      </div>
    </form>
  </div>
</div>

<div class="toast" id="toast" hidden>Could not delete your account. Please try again.</div>

<script>
(() => {
  // ----- logout / delete popup -----
  const modal = document.getElementById('logoutModal');
  const cancelBtn = document.getElementById('cancelLogout');
  const confirmText = document.getElementById('confirmText');
  const deleteBtn = document.getElementById('deleteBtn');

  const openModal = () => { modal.hidden = false; document.body.style.overflow = 'hidden'; cancelBtn.focus(); };
  const closeModal = () => { modal.hidden = true; document.body.style.overflow = ''; confirmText.value = ''; deleteBtn.disabled = true; };

  ['openLogout', 'openLogoutSide'].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', () => { document.body.classList.remove('nav-open'); openModal(); });
  });
  cancelBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
  confirmText.addEventListener('input', () => { deleteBtn.disabled = confirmText.value.trim() !== 'DELETE'; });

  // show an error if the delete failed on the server
  if (new URLSearchParams(location.search).has('delete_failed')) {
    const t = document.getElementById('toast');
    t.hidden = false;
    setTimeout(() => t.hidden = true, 5000);
    history.replaceState(null, '', 'dashboard.php');
  }

  // time-based greeting
  const h = new Date().getHours();
  const g = h < 5 ? 'Late-night session?' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const el = document.getElementById('greeting');
  if (el) el.textContent = g + ', <?= e($username) ?> 👋';

  // mobile sidebar
  const body = document.body;
  document.getElementById('menuBtn').addEventListener('click', () => body.classList.toggle('nav-open'));
  document.getElementById('scrim').addEventListener('click', () => body.classList.remove('nav-open'));
  document.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => body.classList.remove('nav-open')));

  // tabs + search filtering
  const cards = [...document.querySelectorAll('#grid .game-card')];
  const tabs = [...document.querySelectorAll('.tab')];
  const search = document.getElementById('gameSearch');
  const empty = document.getElementById('empty');
  let filter = 'all';

  const apply = () => {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach(c => {
      const okTab = filter === 'all' || c.dataset.status === filter;
      const okSearch = !q || c.dataset.name.includes(q);
      const vis = okTab && okSearch;
      c.style.display = vis ? '' : 'none';
      if (vis) shown++;
    });
    empty.style.display = shown ? 'none' : 'block';
  };
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    filter = t.dataset.filter;
    apply();
  }));
  search.addEventListener('input', apply);

  // sidebar "Zombie Survival" jumps to the Coming Soon tab
  const soonLink = document.querySelector('[data-jump="soon"]');
  if (soonLink) soonLink.addEventListener('click', () => document.querySelector('.tab[data-filter="soon"]').click());
})();
</script>
</body>
</html>
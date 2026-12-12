window.prepareConcert = function prepareConcert(env, { wake, release }) {
  const $ = (id) => document.getElementById(id);
  const { sound, keys, colors } = env;
  const notes = ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"];
  const player = $("sing"),
    seek = $("seek"),
    phrase = $("phrase"),
    settings = $("bindings");
  const storageKey = "fuzzClub.recital.keys.v1";
  const defaults = [..."ASDFGHJ"];
  const rows = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  const isKey = (k) => typeof k === "string" && /^[A-Z0-9]$/.test(k);
  const keyOf = (e) => {
    if (/^(?:Key[A-Z]|Digit[0-9]|Numpad[0-9])$/.test(e.code)) return e.code.slice(-1);
    return e.key.toUpperCase();
  };
  let mapping = defaults;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved) && saved.every(isKey) && new Set(saved).size === saved.length) {
      if (saved.length === keys.length) mapping = saved;
      // 保留旧版六个键位；如果 J 已经分配，改用右侧第一个空闲键。
      if (saved.length === keys.length - 1) {
        const spare = [..."JKLMNOP"].find((key) => !saved.includes(key));
        mapping = [...saved, spare];
      }
    }
  } catch {
    /* 浏览器不开放本地存储时，只在本页生效。 */
  }
  function labelKeys() {
    keys.forEach((button, i) => {
      button.textContent = mapping[i];
      button.dataset.note = notes[i];
      button.setAttribute("aria-keyshortcuts", mapping[i]);
      button.setAttribute("aria-label", notes[i] + "，按键 " + mapping[i]);
    });
  }
  labelKeys();
  function resolve(e) {
    if (settings.open || songbook.open) return null;
    if (e.key === " ") return " ";
    const i = mapping.indexOf(keyOf(e));
    return i === -1 ? null : String(i + 1);
  }

  const tracks = window.recitalTracks;
  const songbook = $("songbook"),
    songGrid = $("songs");
  const cover = document.querySelector(".cover");
  let selected = -1,
    track,
    melody,
    ctx,
    song,
    base = 0,
    position = 0,
    resumeOnRelease = false;
  let lastLine = -1,
    shownNote = null;
  const timeLabel = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t) % 60).padStart(2, "0");
  env.score = Array(keys.length).fill(null);
  env.performing = false;

  // 选择新歌只替换自动演唱声部，已按下的手动琴键仍由各自的松开事件释放。
  function selectTrack(index) {
    if (index === selected) return;
    const continuePlaying = env.performing;
    song?.stop();
    song = null;
    env.performing = false;
    resumeOnRelease = false;
    position = 0;
    selected = index;
    track = tracks[selected];
    melody = track.events.filter((e) => e.lead);
    lastLine = -1;
    shownNote = null;
    env.score.fill(null);
    env.beat = 0;
    seek.max = track.duration;
    document.body.dataset.song = track.id;
    cover.innerHTML = recitalCover(track.id);
    $("song-title").textContent = track.title;
    Array.from(songGrid.children).forEach((button, i) => {
      button.setAttribute("aria-current", String(i === selected));
    });
    controls();
    if (continuePlaying) play();
    else if (ctx) wake();
  }
  for (const [i, entry] of tracks.entries()) {
    const button = document.createElement("button");
    button.innerHTML = recitalCover(entry.id);
    const name = document.createElement("strong");
    name.textContent = entry.title;
    const length = document.createElement("time");
    length.textContent = timeLabel(entry.duration);
    button.append(name, length);
    button.onclick = () => {
      songbook.close();
      selectTrack(i);
    };
    songGrid.append(button);
  }
  $("choose").onclick = cover.onclick = () => {
    release();
    songbook.showModal();
    songGrid.children[selected].focus({ preventScroll: true });
  };
  $("close-list").onclick = () => songbook.close();
  $("prev").onclick = () => selectTrack((selected + tracks.length - 1) % tracks.length);
  $("next").onclick = () => selectTrack((selected + 1) % tracks.length);
  function renderTime() {
    const stamp = timeLabel(position) + " / " + timeLabel(track.duration);
    if ($("clock").textContent !== stamp) {
      $("clock").textContent = stamp;
      seek.setAttribute("aria-valuetext", stamp);
    }
    seek.value = position;
    seek.style.setProperty("--fill", (position / track.duration) * 100 + "%");
  }
  function controls() {
    const on = env.performing;
    const stageLights = on || (position > 0 && position < track.duration);
    document.body.classList.toggle("night", stageLights);
    document.body.classList.toggle("playing", on);
    $("hint").hidden = stageLights;
    phrase.hidden = !stageLights;
    if (!stageLights) trail.hidden = true;
    player.querySelector("span").textContent = on
      ? "暂停演唱"
      : position >= track.duration
        ? "再唱一次"
        : position
          ? "继续演唱"
          : "开始演唱";
    player.querySelector("use").setAttribute("href", on ? "#i-pause" : "#i-play");
    renderTime();
  }
  // 每首曲子的分句和节拍各不相同，使用当前主旋律事件确定跟弹位置。
  function showScore() {
    env.score.fill(null);
    if (env.performing) {
      env.beat = track.beatAt(position);
      for (const event of track.events) {
        if (position >= event.start && position < event.end) env.score[event.i] = event;
      }
    }
    if (phrase.hidden) {
      trail.hidden = true;
      return;
    }
    const active = melody.findLast((e) => position >= e.start) ?? melody[0];
    env.guide = active;
    if (lastLine !== active.line) {
      lastLine = active.line;
      const line = melody.filter((e) => e.line === lastLine);
      phrase.replaceChildren(
        ...line.map((event) => {
          const key = document.createElement("span");
          key.textContent = mapping[event.i];
          key.style.setProperty("--color", colors[event.i]);
          if (event.octave) key.classList.add(event.octave < 0 ? "lower" : "upper");
          return key;
        }),
      );
      shownNote = null;
    }
    if (shownNote !== active) {
      shownNote = active;
      const index = melody.indexOf(active) - melody.findIndex((e) => e.line === lastLine);
      Array.from(phrase.children).forEach((key, j) => {
        key.classList.toggle("current", j === index);
        key.classList.toggle("passed", j < index);
      });
    }
    const progress = position - active.start;
    trail.hidden =
      track.id !== "star" ||
      env.reduced ||
      active.end - active.start < 0.9 ||
      progress < 0 ||
      progress > 1;
    if (!trail.hidden) {
      trail.style.opacity = Math.sin(progress * Math.PI);
      trail.style.transform =
        "translate3d(" +
        ((lastLine % 2 ? 32 : 95) - progress * 24) +
        "vw," +
        (3 + progress * 16) +
        "vh,0) rotate(-34deg)";
    }
  }
  function update() {
    if (!env.performing) return;
    position = Math.min(track.duration, Math.max(0, ctx.currentTime - base));
    if (position === track.duration) {
      song.stop();
      env.performing = false;
      controls();
    } else renderTime();
    showScore();
  }
  function play() {
    ctx = sound.unlock();
    if (!ctx) {
      notice("浏览器无法播放音频，请检查声音权限");
      return;
    }
    song ??= makeRecital(ctx, sound.output, track);
    if (position >= track.duration) position = 0;
    base = song.play(position) - position;
    env.performing = true;
    controls();
    showScore();
    wake();
  }
  function pause() {
    resumeOnRelease = false;
    if (!env.performing) return;
    update();
    song.stop();
    env.performing = false;
    controls();
    showScore();
    wake();
  }
  function rewind() {
    pause();
    position = 0;
    controls();
    wake();
  }
  player.onclick = () => (env.performing ? pause() : play());
  seek.oninput = () => {
    const next = seek.valueAsNumber;
    if (env.performing) {
      pause();
      resumeOnRelease = true;
    }
    position = next;
    controls();
    showScore();
    wake();
  };
  function finishSeek() {
    if (!resumeOnRelease) return;
    resumeOnRelease = false;
    if (position < track.duration) play();
  }
  // WebKit 点按轨道可能只触发 input，拖动到控件外松开时也要接着唱。
  let seekPointer;
  seek.onpointerdown = (e) => {
    seekPointer = e.pointerId;
  };
  function releaseSlider(e) {
    if (e.pointerId !== seekPointer) return;
    seekPointer = null;
    finishSeek();
  }
  window.addEventListener("pointerup", releaseSlider);
  window.addEventListener("pointercancel", releaseSlider);
  seek.onchange = seek.onblur = finishSeek;

  let draft, chosen;
  const slots = $("slots"),
    board = $("board");
  let messageTimer;
  function notice(text) {
    clearTimeout(messageTimer);
    $("notice").textContent = text;
    messageTimer = setTimeout(() => ($("notice").textContent = ""), 2200);
  }
  function highlight(i, feedback = "") {
    chosen = i;
    [...slots.children].forEach((slot, j) => {
      slot.setAttribute("aria-pressed", i === j);
      slot.querySelector("kbd").textContent = draft[j];
    });
    board.querySelectorAll("button").forEach((key) => {
      const owner = draft.indexOf(key.textContent);
      key.classList.toggle("bound", owner >= 0);
      key.style.setProperty("--color", colors[owner] || "white");
      key.setAttribute("aria-pressed", owner === chosen);
    });
    $("feedback").textContent = feedback || "正在设置 " + notes[chosen] + "，可用 A–Z 或 0–9";
  }
  function assign(k) {
    const prev = draft.indexOf(k);
    const old = draft[chosen];
    if (prev >= 0) draft[prev] = old;
    draft[chosen] = k;
    const swap = prev >= 0 && prev !== chosen ? "，" + notes[prev] + " 已换成 " + old : "";
    highlight((chosen + 1) % notes.length, notes[chosen] + " → " + k + swap);
  }
  notes.forEach((name, i) => {
    const slot = document.createElement("button");
    slot.style.setProperty("--color", colors[i]);
    const mini = document.createElement("span");
    mini.className = "mini";
    mini.style.backgroundImage = 'url("' + env.portraits[i] + '")';
    slot.append(mini, name, document.createElement("kbd"));
    slot.onclick = () => highlight(i);
    slots.append(slot);
  });
  for (const row of rows) {
    const line = document.createElement("div");
    for (const k of row) {
      const key = document.createElement("button");
      key.textContent = k;
      key.onclick = () => assign(k);
      line.append(key);
    }
    board.append(line);
  }
  $("configure").onclick = () => {
    pause();
    release();
    draft = [...mapping];
    highlight(0);
    settings.showModal();
    slots.firstElementChild.focus({ preventScroll: true });
  };
  window.addEventListener(
    "keydown",
    (e) => {
      if (!settings.open || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const k = keyOf(e);
      if (!isKey(k)) return;
      e.preventDefault();
      if (!e.repeat) assign(k);
    },
    true,
  );
  $("dismiss").onclick = () => settings.close();
  for (const dialog of [settings, songbook]) {
    dialog.onclick = (e) => {
      if (e.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        dialog.close();
    };
  }
  $("restore").onclick = () => {
    draft = [...defaults];
    highlight(0, "已恢复默认，保存后生效");
  };
  $("save").onclick = () => {
    mapping = draft;
    labelKeys();
    lastLine = -1;
    showScore();
    settings.close();
    try {
      localStorage.setItem(storageKey, JSON.stringify(mapping));
      notice("键位已保存");
    } catch {
      notice("键位已更改，仅本次有效");
    }
  };
  // 星光只在演唱时出现，星位固定以免重播时闪跳。
  const sky = $("sky");
  for (let i = 0; i < 76; i++) {
    const dot = document.createElement("i");
    const top = (i * 31.37 + 18 * Math.sin(i * 3.17) + 79) % 92;
    dot.style.cssText =
      "left:" +
      ((i * 17.31) % 100) +
      "%;top:" +
      top +
      "%;animation-delay:-" +
      (i % 13) * 0.28 +
      "s";
    sky.append(dot);
  }
  // 每句长音对应一颗流星，拖动进度时也按乐曲时间定位。
  const trail = document.createElement("div");
  trail.id = "trail";
  sky.append(trail);
  selectTrack(0);
  return { update, resolve, pause, rewind };
};

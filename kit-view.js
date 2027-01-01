// Pictures of the drummer's kit, from the drum stool and from above. Every sound has its own place, which lights up when it's heard.
// Also the lines in Play freely, one for each sound. my-kit.js decides what to show. Defines globalThis.FormClickKitView.
(function (root) {
  "use strict";
  // Each piece of the kit, and the sounds it can make.
  const PIECES = {
    kick: { name: "Bass drum", sounds: ["kick"] }, crash: { name: "Crash", sounds: ["crash"] }, ride: { name: "Ride", sounds: ["ride", "bell"] },
    htom: { name: "High tom", sounds: ["htom"] }, mtom: { name: "Middle tom", sounds: ["mtom"] }, ftom: { name: "Floor tom", sounds: ["ftom"] },
    snare: { name: "Snare", sounds: ["snare", "cross"] }, crash2: { name: "Second crash", sounds: ["crash2"] }, hat: { name: "Hi-hat", sounds: ["closed", "open", "foot"] }
  };
  const pieceOf = (id) => Object.keys(PIECES).find((piece) => PIECES[piece].sounds.includes(id));

  // ---- From the drum stool. boxes are where to tap: [left, top, width, height] ----
  function stool(has) {
    const two = has("mtom");
    const shell = (id, x, y, w, h, e) => {
      const ribs = [0.2, 0.5, 0.8].map((k) => `<path class="rib" d="M${Math.round(x - w / 2 + w * k)} ${Math.round(y + e * Math.sqrt(1 - (2 * k - 1) ** 2)) + 6}v${h - 12}"/>`).join("");
      return `<path data-sound="${id}" d="M${x - w / 2} ${y}v${h}a${w / 2} ${e} 0 0 0 ${w} 0v-${h}z"/><ellipse data-sound="${id}" cx="${x}" cy="${y}" rx="${w / 2}" ry="${e}"/>${ribs}`;
    };
    const tomX = two ? 180 : 204;
    const hats = (y) => `<ellipse data-sound="closed open foot" data-lit="closed open" cx="46" cy="${y}" rx="40" ry="8"/>`;
    return {
      width: has("crash2") ? 484 : 462, height: 304,
      art: {
        crash: '<path class="stand" d="M100 60L112 288M112 262L90 292M112 262L134 292"/><g transform="rotate(-8 100 58)"><ellipse data-sound="crash" cx="100" cy="58" rx="72" ry="15"/><ellipse class="cup" cx="100" cy="53" rx="14" ry="5"/></g>',
        ride: `<path class="stand" d="M384 66L376 290M376 262L354 292M376 262L400 292"/><g transform="rotate(8 372 62)"><ellipse data-sound="ride bell" data-lit="ride" cx="372" cy="62" rx="84" ry="19"/>${has("bell") ? '<ellipse data-sound="bell" cx="372" cy="56" rx="21" ry="9"/>' : ""}</g>`,
        crash2: '<path class="stand" d="M434 152L440 290M440 262L420 292M440 262L462 292"/><g transform="rotate(8 434 150)"><ellipse data-sound="crash2" cx="434" cy="150" rx="46" ry="11"/><ellipse class="cup" cx="434" cy="146" rx="10" ry="4"/></g>',
        kick: '<path class="stand" d="M172 276L156 294M276 276L292 294"/><circle data-sound="kick" cx="222" cy="214" r="74"/><circle class="rib thin" cx="222" cy="214" r="64"/><circle class="rib thin" cx="222" cy="214" r="18"/>',
        htom: shell("htom", tomX, 86, two ? 70 : 76, 40, 13),
        mtom: shell("mtom", 260, 94, 74, 42, 13),
        ftom: `<path class="stand" d="M282 220V292M344 220V292"/>${shell("ftom", 312, 186, 84, 76, 15)}`,
        snare: `<path class="stand" d="M128 232V280M128 262L108 292M128 262L150 292"/>${shell("snare", 128, 190, 86, 30, 15).replaceAll('data-sound="snare"', 'data-sound="snare cross" data-lit="snare"')}${has("cross") ? '<path class="stick" data-sound="cross" d="M92 183L172 199"/>' : ""}`,
        hat: `<path class="stand" d="M46 134V284M46 262L26 290M46 262L64 290"/>${hats(160)}<g class="top-hat">${hats(152)}</g>${has("foot") ? '<path data-sound="foot" d="M36 280h22l6 18h-34z"/>' : ""}`
      },
      boxes: { kick: [172, 142, 96, 156], crash: [26, 26, 146, 64], ride: [288, 28, 168, 68], crash2: [386, 118, 94, 64], htom: [tomX - 40, 68, 80, 78], mtom: [221, 76, 78, 82], ftom: [266, 166, 92, 116], snare: [84, 168, 88, 76], hat: [2, 130, 82, 172] }
    };
  }

  // ---- From above. A harder hit gets a wider ring ----
  function above(has) {
    const two = has("mtom");
    const at = { crash: [96, 74, 54], htom: [222, 84, 42], mtom: [308, 74, 38], ride: [424, 112, 72], hat: [74, 232, 54], snare: [190, 268, 54], kick: [290, 188, 58], ftom: [392, 292, 62], crash2: [478, 232, 38] };
    const round = (piece, sounds, lit = sounds) => { const [x, y, r] = at[piece]; return `<circle class="ring" cx="${x}" cy="${y}" r="${r + 7}"/><circle data-sound="${sounds}" data-lit="${lit}" cx="${x}" cy="${y}" r="${r}"/>`; };
    const words = (x, y, text, sound = "", small = "") => `<text class="${small}" x="${x}" y="${y}" data-sound="${sound}">${text}</text>`;
    const plain = (piece, text, small) => round(piece, piece) + words(at[piece][0], at[piece][1] + 6, text, piece, small);
    return {
      width: 520, height: 384,
      art: {
        crash: plain("crash", "Crash"), kick: plain("kick", "Bass"), htom: plain("htom", two ? "High" : "Tom"), mtom: plain("mtom", "Mid"), ftom: plain("ftom", "Floor tom"), crash2: plain("crash2", "Crash 2", "tight"),
        ride: round("ride", "ride bell", "ride") + words(424, 74, "Ride", "ride") + (has("bell") ? `<circle data-sound="bell" cx="424" cy="112" r="24"/>${words(424, 117, "Bell", "bell", "fine")}` : ""),
        snare: round("snare", "snare cross", "snare") + words(190, 246, "Snare", "snare") + (has("cross") ? `<path class="stick" data-sound="cross" d="M146 262L240 300"/>${words(190, 350, "Cross-stick", "", "fine")}` : ""),
        // The open hi-hat is the outer part, closed the middle, and the foot has the pedal.
        hat: round("hat", "closed open foot", has("open") ? "open" : "closed") + words(74, 167, "Hi-hat")
          + (has("open") ? words(74, 196, "Open", "open", "fine") + (has("closed") ? `<circle data-sound="closed" cx="74" cy="232" r="28"/>${words(74, 237, "Closed", "closed", "fine")}` : "") : "")
          + (has("foot") ? `<rect data-sound="foot" x="52" y="306" width="44" height="66" rx="10"/>${words(74, 344, "Foot", "foot", "fine")}` : "")
      },
      boxes: Object.fromEntries(Object.entries(at).map(([piece, [x, y, r]]) => [piece, piece === "hat" ? [14, 172, 120, 206] : [x - r - 5, y - r - 5, 2 * r + 10, 2 * r + 10]]))
    };
  }

  const VIEWS = { stool: stool, above: above };
  function layout(view, have) {
    const drawn = VIEWS[view]((id) => have.includes(id));
    const pieces = Object.keys(PIECES).filter((piece) => PIECES[piece].sounds.some((id) => have.includes(id)));
    // Stands go behind everything, so a drum is never crossed by one.
    const order = view === "stool" ? ["crash", "ride", "crash2", "kick", "htom", "mtom", "ftom", "snare", "hat"] : Object.keys(PIECES);
    return { ...drawn, pieces, svg: order.filter((piece) => pieces.includes(piece)).map((piece) => `<g data-piece="${piece}"${["crash", "crash2", "ride", "hat"].includes(piece) ? ' class="metal"' : ""}>${drawn.art[piece]}</g>`).join("") };
  }

  // have: the sounds to draw. known: those already learned, which get a gold edge. tap(piece) is optional.
  function picture({ view, have, known, tap }) {
    const { width, height, svg, pieces, boxes } = layout(view, have);
    const node = document.createElement("div");
    node.className = `kit-pic ${view}`;
    node.style.aspectRatio = `${width} / ${height}`;
    node.innerHTML = `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${svg}</svg>`;
    const shapes = [...node.querySelectorAll("[data-sound]")];
    shapes.forEach((shape) => shape.classList.toggle("known", shape.dataset.sound.split(" ").some((id) => known.includes(id))));
    const buttons = tap ? pieces.map((piece) => {
      const button = document.createElement("button");
      const [x, y, w, h] = boxes[piece];
      button.type = "button";
      button.dataset.tap = piece;
      button.setAttribute("aria-label", `${PIECES[piece].name}: learn again`);
      Object.assign(button.style, { left: `${x / width * 100}%`, top: `${y / height * 100}%`, width: `${w / width * 100}%`, height: `${h / height * 100}%` });
      button.addEventListener("click", () => tap(piece));
      return button;
    }) : [];
    node.append(...buttons);
    const timers = {};
    return {
      node,
      pick: (piece) => buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.tap === piece))),
      // hard: 0 to 1
      light(id, hard) {
        const group = node.querySelector(`[data-piece="${pieceOf(id)}"]`);
        if (!group) return;
        const lit = shapes.filter((shape) => (shape.dataset.lit || shape.dataset.sound).split(" ").includes(id));
        group.style.setProperty("--hard", String(Math.round(72 + 28 * hard)));
        group.style.setProperty("--ring", `${Math.round(4 + 12 * hard)}px`);
        group.classList.add("lit");
        group.classList.toggle("opened", id === "open");
        lit.forEach((shape) => shape.classList.add("hit"));
        clearTimeout(timers[id]);
        timers[id] = setTimeout(() => {
          lit.forEach((shape) => shape.classList.remove("hit"));
          if (!group.querySelector(".hit")) group.classList.remove("lit", "opened");
        }, 200);
      }
    };
  }

  // lanes: [{ id, name }] from the top. hits: [{ time, ids, hard }], and now is on the same clock.
  function drawLines(canvas, lanes, hits, now) {
    const width = canvas.clientWidth, narrow = width < 560;
    if (!width) return;
    const seconds = narrow ? 4 : 8, tall = Math.round(Math.min(32, Math.max(23, innerHeight * (narrow ? 0.34 : 0.44) / lanes.length))), left = narrow ? 112 : 130;
    const ratio = window.devicePixelRatio || 1, height = lanes.length * tall;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); canvas.style.height = `${height}px`; }
    const pen = canvas.getContext("2d");
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.textBaseline = "middle";
    pen.font = `${narrow ? 14 : 15}px Inter, system-ui, sans-serif`;
    lanes.forEach(({ id, name }, index) => {
      const y = index * tall + tall / 2;
      const mine = hits.filter((hit) => hit.ids.includes(id) && now - hit.time < seconds);
      const fresh = (hit) => now - hit.time < 0.28; // naming a hit takes the first 0.08 of it
      pen.fillStyle = mine.some(fresh) ? "#8eb8ed" : "#b3b0a5";
      pen.fillText(name, 0, y);
      pen.fillStyle = "#363b36";
      pen.fillRect(left, y, width - left, 1);
      mine.forEach((hit) => {
        pen.fillStyle = fresh(hit) ? "#8eb8ed" : "#d6b25e";
        pen.beginPath();
        pen.arc(left + 10 + (1 - (now - hit.time) / seconds) * (width - left - 20), y, 3 + 6 * hit.hard, 0, 7);
        pen.fill();
      });
    });
  }

  const api = { PIECES, pieceOf, layout, picture, drawLines };
  root.FormClickKitView = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);

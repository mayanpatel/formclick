(function attachFormClickCore(root, factory) {
  const api = factory();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  root.FormClickCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createFormClickCore() {
  function getTotalBars(form) {
    return form.sections.reduce((total, section) => total + section.bars, 0);
  }

  function getSectionForBar(barIndex, form) {
    let runningBars = 0;

    for (let index = 0; index < form.sections.length; index += 1) {
      const section = form.sections[index];
      const start = runningBars;
      const end = start + section.bars;

      if (barIndex >= start && barIndex < end) {
        return { index, label: section.label, start, end, bars: section.bars };
      }

      runningBars = end;
    }

    const index = form.sections.length - 1;
    const section = form.sections[index];
    return {
      index,
      label: section.label,
      start: getTotalBars(form) - section.bars,
      end: getTotalBars(form),
      bars: section.bars
    };
  }

  function getLoopRange(form, sectionLoopValue) {
    const totalBars = getTotalBars(form);

    if (sectionLoopValue === "off") {
      return { active: false, start: 0, bars: totalBars, sectionIndex: null };
    }

    const sectionIndex = Number(sectionLoopValue);
    const section = form.sections[sectionIndex];
    if (!section) {
      return { active: false, start: 0, bars: totalBars, sectionIndex: null };
    }

    const start = form.sections
      .slice(0, sectionIndex)
      .reduce((total, current) => total + current.bars, 0);

    return { active: true, start, bars: section.bars, sectionIndex };
  }

  function getPositionFromBeat({ beatIndex, form, beatsPerBar, sectionLoopValue = "off" }) {
    const totalBars = getTotalBars(form);
    const beatsPerChorus = totalBars * beatsPerBar;

    if (beatIndex < 0) {
      return {
        isCountIn: true,
        countInBeat: Math.abs(beatIndex),
        barIndex: 0,
        beatInBar: 1,
        chorus: 1,
        section: getSectionForBar(0, form)
      };
    }

    const loop = getLoopRange(form, sectionLoopValue);
    let absoluteBeatInForm = beatIndex % beatsPerChorus;
    let chorus = Math.floor(beatIndex / beatsPerChorus) + 1;

    if (loop.active) {
      const loopBeats = loop.bars * beatsPerBar;
      absoluteBeatInForm = loop.start * beatsPerBar + beatIndex % loopBeats;
      chorus = Math.floor(beatIndex / loopBeats) + 1;
    }

    const barIndex = Math.floor(absoluteBeatInForm / beatsPerBar);
    return {
      isCountIn: false,
      barIndex,
      beatInBar: absoluteBeatInForm % beatsPerBar + 1,
      chorus,
      section: getSectionForBar(barIndex, form)
    };
  }

  // Changing the loop while playing keeps the bar you are on, when the new loop has that bar.
  function remapBeatForLoop({ beatIndex, form, beatsPerBar, from, to }) {
    if (beatIndex < 0) {
      return beatIndex;
    }

    const position = getPositionFromBeat({ beatIndex, form, beatsPerBar, sectionLoopValue: from });
    const loop = getLoopRange(form, to);
    if (position.barIndex < loop.start || position.barIndex >= loop.start + loop.bars) {
      return beatIndex;
    }

    const beatInLoop = (position.barIndex - loop.start) * beatsPerBar + position.beatInBar - 1;
    return (position.chorus - 1) * loop.bars * beatsPerBar + beatInLoop;
  }

  function isClickGapBeat(beatIndex, beatsPerBar, gapBars) {
    if (beatIndex < 0 || !Number.isInteger(gapBars) || gapBars < 1) {
      return false;
    }

    const barNumber = Math.floor(beatIndex / beatsPerBar);
    return Math.floor(barNumber / gapBars) % 2 === 1;
  }

  function getTradingOptions(form) {
    // On a longer form, "sections" only differs from 8s when a section isn't eight bars.
    const unevenSections = getTotalBars(form) > 16 && form.sections.some((section) => section.bars !== 8);

    return [
      { value: "normal", label: "Off" },
      { value: "trade2", label: "Trade 2s" },
      { value: "trade4", label: "Trade 4s" },
      { value: "trade8", label: "Trade 8s" },
      ...(unevenSections ? [{ value: "tradeSections", label: "Trade sections" }] : []),
      { value: "tradeChoruses", label: "Trade choruses" }
    ];
  }

  function getTradeBlockBars(mode) {
    const match = /^trade(2|4|8)$/.exec(mode);
    return match ? Number(match[1]) : 0;
  }

  // The band's turn this bar belongs to: where it starts and how long it is, counting bars from the top of the first
  // chorus. index counts the band's turns. Null when it's the player's go or nobody is trading.
  function getBandTurn(position, mode, loop, sectionCount = 2) {
    if (position.isCountIn || mode === "normal" || isTradingMuteBar(position, mode, loop)) {
      return null;
    }

    const chorusStart = (position.chorus - 1) * loop.bars;
    if (mode === "tradeSections" && !loop.active) {
      return { startBar: chorusStart + position.section.start, bars: position.section.bars, index: (position.chorus - 1) * Math.ceil(sectionCount / 2) + position.section.index / 2 };
    }

    const tradeBars = getTradeBlockBars(mode);
    if (!tradeBars) {
      return { startBar: chorusStart, bars: loop.bars, index: (position.chorus - 1) / 2 };
    }

    const block = Math.floor((chorusStart + position.barIndex - loop.start) / tradeBars);
    return { startBar: block * tradeBars, bars: tradeBars, index: block / 2 };
  }

  function isTradingMuteBar(position, mode, loop) {
    if (position.isCountIn || mode === "normal") {
      return false;
    }

    if (mode === "tradeChoruses") {
      return position.chorus % 2 === 0;
    }

    if (mode === "tradeSections") {
      return loop.active ? position.chorus % 2 === 0 : position.section.index % 2 === 1;
    }

    const tradeBars = getTradeBlockBars(mode);
    if (!tradeBars) {
      return false;
    }

    // Count bars across choruses so turns keep alternating on forms such as a 12-bar blues.
    const relativeBar = Math.max(0, position.barIndex - loop.start);
    const barsPlayed = (position.chorus - 1) * loop.bars + relativeBar;
    return Math.floor(barsPlayed / tradeBars) % 2 === 1;
  }

  function shouldPlayMainClick(position, clickMode) {
    if (position.isCountIn) {
      return true;
    }

    if (clickMode === "off") {
      return false;
    }

    if (clickMode === "quarter") {
      return true;
    }

    if (clickMode === "twoFour") {
      return position.beatInBar === 2 || position.beatInBar === 4;
    }

    return position.beatInBar === 1;
  }

  function getNearestSampleNote(midiNote, sampleNotes) {
    return sampleNotes.reduce((nearest, note) => (
      Math.abs(note - midiNote) < Math.abs(nearest - midiNote) ? note : nearest
    ));
  }

  function clampPhraseRange(startBeat, lengthBeats, totalBeats) {
    const safeStart = Math.min(Math.max(0, startBeat), Math.max(0, totalBeats - 1));
    const safeLength = Math.min(Math.max(1, lengthBeats), totalBeats - safeStart);
    return { startBeat: safeStart, lengthBeats: safeLength, endBeat: safeStart + safeLength };
  }

  function parseSectionDefinition(value) {
    const parts = value.split(",").map((part) => part.trim()).filter(Boolean);
    if (!parts.length) {
      return null;
    }

    const sections = [];
    for (const part of parts) {
      const match = /^([^:]+):([1-9][0-9]?)$/.exec(part);
      if (!match) {
        return null;
      }

      sections.push({ label: match[1].trim().slice(0, 4), bars: Number(match[2]) });
    }

    return sections;
  }

  function normalizeSongSections(sections) {
    if (!Array.isArray(sections) || !sections.length) {
      return null;
    }

    const normalized = sections.map((section) => ({
      label: typeof section?.label === "string" ? section.label.trim() : "",
      bars: Number(section?.bars)
    }));
    const totalBars = normalized.reduce((total, section) => total + section.bars, 0);

    if (normalized.some((section) => !section.label || !Number.isInteger(section.bars) || section.bars < 1) || totalBars > 256) {
      return null;
    }

    return normalized;
  }

  function resolveSongFormDefinition(preset, availableForms) {
    const knownForm = typeof preset?.formKey === "string" && preset.formKey !== "customUser"
      ? availableForms[preset.formKey]
      : null;
    if (knownForm?.sections) {
      return {
        formKey: preset.formKey,
        sections: knownForm.sections,
        usesCustomForm: false
      };
    }

    const customSections = normalizeSongSections(preset?.sections);
    if (!customSections) {
      return null;
    }

    return {
      formKey: "customUser",
      sections: customSections,
      usesCustomForm: true
    };
  }

  return {
    clampPhraseRange,
    getLoopRange,
    getNearestSampleNote,
    getPositionFromBeat,
    getSectionForBar,
    getTotalBars,
    remapBeatForLoop,
    getBandTurn,
    getTradeBlockBars,
    getTradingOptions,
    isClickGapBeat,
    isTradingMuteBar,
    normalizeSongSections,
    resolveSongFormDefinition,
    parseSectionDefinition,
    shouldPlayMainClick
  };
});

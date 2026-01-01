const MSCompiler = (() => {
  // Helper: clean and normalize lines
  function cleanLines(text) {
    return text
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('//')); // remove empty lines and comments
  }

  // Parse raw .MS content into JS object
  function parse(msText) {
    const lines = cleanLines(msText);
    const mod = {
      stats: {},
      onLoad: {},
      state: {},
      update: {}
    };

    let currentSection = null;

    for (let line of lines) {
      // === MOD LOAD ===
      if (line.startsWith('mod load')) {
        const logoMatch = line.match(/logo:(\w+)/);
        if (logoMatch) mod.logo = logoMatch[1];
      } else if (line.startsWith('item name')) {
        mod.name = line.replace('item name', '').trim();
      } else if (line.startsWith('mod load appear message')) {
        mod.startupMessage = line.replace('mod load appear message', '').trim();
      }

      // === MOD CUSTOM ===
      else if (line.startsWith('mod custom')) {
        const statName = line.replace('mod custom', '').trim();
        currentSection = 'stats';
        if (!mod.stats[statName]) mod.stats[statName] = {};
      } else if (/^(power|health|swordPower|rotating|turning)/.test(line)) {
        let [key, ...rest] = line.split(/\s+/);
        let val = rest.join(' ');

        // Convert numeric and boolean values
        if (!isNaN(parseFloat(val))) val = parseFloat(val);
        else if (val.toLowerCase() === 'true') val = true;
        else if (val.toLowerCase() === 'false') val = false;

        mod.stats[key] = val;
      }

      // === ONLOAD EVENTS ===
      else if (line.startsWith('upon mod loaded if failed:')) {
        mod.onLoad.failed = line.split(':')[1].trim();
      } else if (line.startsWith('upon mod loaded if succeed:')) {
        mod.onLoad.success = line.split(':')[1].trim();
      }

      // === MOD STATE ===
      else if (line.startsWith('new mod eq to')) {
        const parts = line.replace('new mod eq to', '').trim().split(':');
        mod.state.type = parts[0].trim();
        mod.state.logo = parts[1]?.trim() || mod.logo;
      }

      // === MOD UPDATE ===
      else if (line.startsWith('mod update eq date')) {
        const datePart = line.replace('mod update eq date', '').trim();
        mod.update.date = datePart.split('eq')[0].trim();
        mod.update.enabled = datePart.includes('true');
      } else if (line.startsWith('mod updated:sucess')) {
        mod.update.result = mod.update.result || {};
        mod.update.result.success = line.includes('true');
      } else if (line.startsWith('mod updated:failed')) {
        mod.update.result = mod.update.result || {};
        mod.update.result.failed = line.includes('true');
      }
    }

    // Validate required fields
    if (!mod.name) throw new Error('MS Compiler Error: mod name is required.');
    if (!mod.logo) throw new Error('MS Compiler Error: mod logo is required.');

    return mod;
  }

  // Load .MS file from URL or path
  async function load(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to load ${url}`);
    const text = await response.text();
    return parse(text);
  }

  return { parse, load };
})();

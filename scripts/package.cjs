const packager = require('@electron/packager');
packager({ dir: '.', name: 'Dekas', platform: 'win32', arch: 'x64', out: 'release', overwrite: true, asar: true,
  ignore: [/^\/(src|tests|docs|artifacts|release|web|supabase|\.superpowers)(\/|$)/, /(^|\/)\.env(?:\.|$)/, /^\/.*\.md$/, /^\/tsconfig\.json$/, /^\/vite\.config\.ts$/],
}).then(paths => console.log(`Windows package: ${paths.join(', ')}`)).catch(error => { console.error(error.message); process.exitCode = 1; });

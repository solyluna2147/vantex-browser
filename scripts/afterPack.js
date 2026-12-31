const { execFileSync } = require('child_process');

exports.default = async function afterPack(context) {
  const appOutDir = context.appOutDir;
  console.log(`[afterPack] Signing with castLabs EVS VMP: ${appOutDir}`);
  execFileSync('python', ['-m', 'castlabs_evs.vmp', 'sign-pkg', appOutDir], {
    stdio: 'inherit'
  });
};

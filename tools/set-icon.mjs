// Puts app/icon.ico into the Windows Neutralino binary (run after `neu update`, before `neu build`).
import * as ResEdit from 'resedit'; import * as PE from 'pe-library'; import fs from 'fs';
const [p = 'app/bin/neutralino-win_x64.exe', icon = 'app/icon.ico'] = process.argv.slice(2);
const exe = PE.NtExecutable.from(fs.readFileSync(p), { ignoreCert: true });
const res = PE.NtExecutableResource.from(exe);
const ico = ResEdit.Data.IconFile.from(fs.readFileSync(icon));
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, groups[0]?.id ?? 1, groups[0]?.lang ?? 1033, ico.icons.map(i => i.data));
res.outputResource(exe); fs.writeFileSync(p, Buffer.from(exe.generate()));
console.log('icon set on', p);

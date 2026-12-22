import * as ResEdit from 'resedit';
import * as PE from 'pe-library';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export function setIcon(path, icon = 'app/icon.ico') {
  const exe = PE.NtExecutable.from(fs.readFileSync(path), { ignoreCert: true });
  exe.newHeader.optionalHeader.subsystem = 2; // IMAGE_SUBSYSTEM_WINDOWS_GUI
  const res = PE.NtExecutableResource.from(exe);
  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(icon));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, groups[0]?.id ?? 1,
    groups[0]?.lang ?? 1033, ico.icons.map(i => i.data));
  res.outputResource(exe);
  fs.writeFileSync(path, Buffer.from(exe.generate()));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  setIcon(process.argv[2] || 'app/bin/neutralino-win_x64.exe', process.argv[3]);
}

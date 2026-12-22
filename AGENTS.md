# Windows development

After testing each development change successfully, automatically rebuild and deploy
the local beta from the development checkout with
`powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/deploy-beta.ps1`.
Run as the desktop user. Verify the Choky Studio BETA shortcut opens a responsive
window showing the expected revision. A dirty checkout adds -dirty to the title.
If the beta is open, protect unsaved work and report any blocked update.
Never clear the beta directory or change its app ID or port during routine updates.
Keep stable releases, the original checkout and stable user data untouched.

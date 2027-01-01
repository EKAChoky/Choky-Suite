using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

internal static class BetaInstaller
{
    [STAThread]
    private static int Main(string[] args)
    {
        bool quiet = args.Length == 1 && args[0] == "/quiet";
        int parentId = 0;
        bool update = args.Length == 2 && args[0] == "/update" && int.TryParse(args[1], out parentId) && parentId > 0;
        try
        {
            string revision;
            using (var reader = new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("revision")))
                revision = reader.ReadToEnd().Trim();

            if (update) WaitForApp(parentId);
            if (!quiet && !update && MessageBox.Show(
                "¿Instalar Choky Studio BETA " + revision + "?\n\nCierra la beta antes de continuar. Se conservarán tus ajustes y presets.",
                "Choky Studio BETA", MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK)
                return 0;

            using (var mutex = new Mutex(false, @"Local\ChokyStudioBetaInstaller"))
            {
                bool locked;
                try { locked = mutex.WaitOne(0); }
                catch (AbandonedMutexException) { locked = true; }
                if (!locked) throw new IOException("Ya hay una actualización en curso.");
                try {
                    Install(InstallDirectory, Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Choky Studio BETA.lnk"));
                }
                finally { mutex.ReleaseMutex(); }
            }

            if (update) Restart();
            else if (!quiet) MessageBox.Show("Revisión instalada: " + revision + "\nAbre «Choky Studio BETA» desde el escritorio.",
                "Choky Studio BETA", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return 0;
        }
        catch (Exception error)
        {
            if (!quiet) MessageBox.Show(error.Message, "No se pudo completar la instalación de la beta",
                MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return 1;
        }
    }

    private static string InstallDirectory
    {
        get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            @"Programs\Choky Studio BETA"); }
    }

    private static void WaitForApp(int parentId)
    {
        Process parent;
        try { parent = Process.GetProcessById(parentId); }
        catch (ArgumentException) { return; }
        using (parent)
        {
            if (!parent.WaitForExit(35000))
                throw new IOException("Choky Studio BETA sigue abierto. Guarda tu trabajo, cierra la aplicación y vuelve a intentarlo.");
        }
    }

    private static void Restart()
    {
        try
        {
            using (Process.Start(new ProcessStartInfo(Path.Combine(InstallDirectory, "ChokyStudioBeta.exe")) {
                UseShellExecute = true, WorkingDirectory = InstallDirectory
            })) { }
        }
        catch
        {
            MessageBox.Show("La actualización está instalada. Abre «Choky Studio BETA» desde el escritorio.",
                "Choky Studio BETA", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
    }

    private static void Install(string dir, string link)
    {
        string exe = Path.Combine(dir, "ChokyStudioBeta.exe");
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic shortcut = shell.CreateShortcut(link);
        bool existingShortcut = File.Exists(link);
        if (existingShortcut && !String.Equals((string)shortcut.TargetPath, exe, StringComparison.OrdinalIgnoreCase))
            throw new IOException("Ya hay un acceso directo con ese nombre y apunta a otro programa.");

        RequireClosed();
        Directory.CreateDirectory(dir);
        string staging = Path.Combine(dir, Guid.NewGuid() + ".tmp");
        bool createdShortcut = false;
        try
        {
            using (var input = Assembly.GetExecutingAssembly().GetManifestResourceStream("beta"))
            using (var output = new FileStream(staging, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                input.CopyTo(output);

            if (!existingShortcut)
            {
                shortcut.TargetPath = exe;
                shortcut.WorkingDirectory = dir;
                shortcut.Arguments = "";
                shortcut.IconLocation = exe + ",0";
                shortcut.Save();
                createdShortcut = true;
            }
            RequireClosed();
            if (File.Exists(exe))
            {
                // Leave existing recovery copies intact, even when another process has one open.
                string backup = exe + ".previous-" + DateTime.UtcNow.ToString("yyyyMMdd-HHmmssfff",
                    System.Globalization.CultureInfo.InvariantCulture) + "-" + Guid.NewGuid().ToString("N");
                File.Replace(staging, exe, backup, true);
            }
            else File.Move(staging, exe);

        }
        catch
        {
            if (createdShortcut && File.Exists(link)) File.Delete(link);
            throw;
        }
        finally { if (File.Exists(staging)) File.Delete(staging); }
    }

    private static void RequireClosed()
    {
        var processes = Process.GetProcessesByName("ChokyStudioBeta");
        foreach (var process in processes) process.Dispose();
        if (processes.Length != 0)
            throw new IOException("Cierra Choky Studio BETA y vuelve a ejecutar el instalador.");
    }
}

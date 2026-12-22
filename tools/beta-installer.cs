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
        try
        {
            string revision;
            using (var reader = new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("revision")))
                revision = reader.ReadToEnd().Trim();

            if (!quiet && MessageBox.Show(
                "¿Instalar Choky Studio BETA " + revision + "?\n\nCierra la beta antes de continuar. Se conservarán tus ajustes y presets.",
                "Choky Studio BETA", MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK)
                return 0;

            using (var mutex = new Mutex(false, @"Local\ChokyStudioBetaInstaller"))
            {
                bool locked;
                try { locked = mutex.WaitOne(0); }
                catch (AbandonedMutexException) { locked = true; }
                if (!locked) throw new IOException("Ya hay una actualización en curso.");
                try { Install(); }
                finally { mutex.ReleaseMutex(); }
            }

            if (!quiet) MessageBox.Show("Revisión instalada: " + revision + "\nAbre «Choky Studio BETA» desde el escritorio.",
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

    private static void Install()
    {
        string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            @"Programs\Choky Studio BETA");
        string exe = Path.Combine(dir, "ChokyStudioBeta.exe");
        string link = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
            "Choky Studio BETA.lnk");
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic shortcut = shell.CreateShortcut(link);
        if (File.Exists(link) && !String.Equals((string)shortcut.TargetPath, exe, StringComparison.OrdinalIgnoreCase))
            throw new IOException("Ya hay un acceso directo con ese nombre y apunta a otro programa.");

        RequireClosed();
        Directory.CreateDirectory(dir);
        string staging = Path.Combine(dir, Guid.NewGuid() + ".tmp");
        try
        {
            using (var input = Assembly.GetExecutingAssembly().GetManifestResourceStream("beta"))
            using (var output = new FileStream(staging, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                input.CopyTo(output);

            RequireClosed();
            if (File.Exists(exe))
            {
                // Keep the prior program as a recovery copy. Never move the profile.
                File.Replace(staging, exe, exe + ".previous", true);
            }
            else File.Move(staging, exe);

            shortcut.TargetPath = exe;
            shortcut.WorkingDirectory = dir;
            shortcut.Arguments = "";
            shortcut.IconLocation = exe + ",0";
            shortcut.Save();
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

# El ejecutable de Neutralino se recibe ya compilado.
%global debug_package %{nil}
%global __strip /bin/true

Name:           chokystudio
Version:        4.10.0
Release:        1%{?dist}
Summary:        Editor de rótulos y plantillas para streaming
# pendiente issue #7
License:        LicenseRef-Unknown
URL:            https://github.com/EKAChoky/Choky-Suite
Source0:        %{name}-%{version}.tar.gz
ExclusiveArch:  x86_64

BuildRequires:  desktop-file-utils
BuildRequires:  ImageMagick
Requires:       gtk3
Requires:       webkit2gtk4.1
Requires:       python3
Requires:       xdg-utils
Recommends:     /usr/bin/ffmpeg

# El ejecutable privado x86_64 que usa el lanzador no es multilib.
%global appdir %{_prefix}/lib/%{name}

%description
Choky Studio permite crear rótulos y plantillas para streaming.

%prep
%setup -q -c

%build
# El fotograma 4 del ICO es el de 256×256.
magick 'app/icon.ico[4]' -strip -define png:exclude-chunk=date,time chokystudio.png

%install
umask 022
install -Dm755 neutralino-linux_x64 "%{buildroot}%{appdir}/neutralino-linux_x64"
install -Dm644 neutralino.config.json "%{buildroot}%{appdir}/neutralino.config.json"
cp -R resources "%{buildroot}%{appdir}/"
find "%{buildroot}%{appdir}/resources" -type d -exec chmod 0755 {} +
find "%{buildroot}%{appdir}/resources" -type f -exec chmod 0644 {} +
install -Dm755 chokystudio.sh "%{buildroot}%{_bindir}/chokystudio"
desktop-file-install --dir="%{buildroot}%{_datadir}/applications" chokystudio.desktop
chmod 0644 "%{buildroot}%{_datadir}/applications/chokystudio.desktop"
install -Dm644 chokystudio.png "%{buildroot}%{_datadir}/icons/hicolor/256x256/apps/chokystudio.png"

%check
desktop-file-validate "%{buildroot}%{_datadir}/applications/chokystudio.desktop"

%files
%defattr(-,root,root,0755)
%{appdir}/
%{_bindir}/chokystudio
%{_datadir}/applications/chokystudio.desktop
%{_datadir}/icons/hicolor/256x256/apps/chokystudio.png

%changelog
* Sat Dec 05 2026 gsus <34393755+gsus67@users.noreply.github.com> - 4.10.0-1
- Paquete inicial de Choky Studio con xdg-utils y permisos normalizados.

# Paquetes Linux de Choky Studio

Ejecuta el bloque común y el de tu distribución desde la raíz del repositorio
en x86_64. La versión `4.10` de `package.json` se escribe como `4.10.0`
en ambas recetas. `npm run dist` prepara `dist/<target>/` con el ejecutable
`chokystudio`, `icon.ico`, `neutralino.config.json` y `resources/`. La
configuración de ambos destinos usa `dataLocation: "system"`. Coloca un
binario local verificado en `app/bin/neutralino-linux_x64` o indica su ruta
con `NEUTRALINO_BIN`.

```sh
version=4.10.0

choky_source() (
    set -eu
    umask 022
    target=$1
    outdir=$2
    tree="dist/$target"
    binary="$tree/chokystudio"
    if [ ! -f "$binary" ] || [ ! -x "$binary" ]; then
        printf 'Falta el ejecutable %s o no tiene permiso de ejecución. Ejecuta npm run dist -- %s.\n' "$binary" "$target" >&2
        exit 1
    fi
    icon="$tree/icon.ico"
    if [ ! -f "$icon" ]; then
        printf 'Falta el icono %s. Ejecuta npm run dist -- %s.\n' "$icon" "$target" >&2
        exit 1
    fi

    stage=$(mktemp -d)
    trap 'rm -rf -- "$stage"' EXIT
    install -Dm644 "$icon" "$stage/app/icon.ico"
    install -m755 "$binary" "$stage/neutralino-linux_x64"
    cp "$tree/neutralino.config.json" packaging/chokystudio.desktop packaging/chokystudio.sh "$stage/"
    test -f "$tree/resources/index.html"
    cp -R "$tree/resources" "$stage/"
    mkdir -p "$outdir"
    chmod 755 "$stage"
    tar --sort=name --owner=0 --group=0 --numeric-owner --mtime=@0 \
        -czf "$outdir/chokystudio-$version.tar.gz" -C "$stage" .
)
```

## Arch Linux

Necesitas `base-devel` y `pacman-contrib` (para `updpkgsums`).
`updpkgsums` escribe el SHA-256 del tarball local en la copia de trabajo
del PKGBUILD.

```sh
(
    set -eu
    npm run dist -- arch
    workdir="$PWD/dist/pkg-arch"
    choky_source arch "$workdir"
    cp packaging/arch/PKGBUILD "$workdir/"
    cd "$workdir"
    updpkgsums
    makepkg -si
)
```

## Fedora

Usa `rpmbuild` de `rpm-build` con `ImageMagick` y `desktop-file-utils`.
Los paquetes quedan bajo `dist/rpmbuild/RPMS/` y `dist/rpmbuild/SRPMS/`.

Fedora instala el ejecutable privado y sus recursos en `/usr/lib/chokystudio`,
la misma ruta que Arch y el lanzador `chokystudio.sh`. El paquete solo admite
x86_64 y contiene un ejecutable interno invocado por el lanzador, por lo que
puede usar `%{_prefix}/lib` según la excepción de las
[guías de Fedora para paquetes sin multilib](https://docs.fedoraproject.org/en-US/packaging-guidelines/#_multilib_exempt_locations).

```sh
(
    set -eu
    npm run dist -- fedora
    topdir="$PWD/dist/rpmbuild"
    choky_source fedora "$topdir/SOURCES"
    rpmbuild -ba --define "_topdir $topdir" packaging/fedora/chokystudio.spec
)
```

## Prueba de arranque

Con el paquete instalado y como usuario normal, abre `chokystudio`, exporta
un rótulo a una carpeta de tu usuario y arranca y detén el servidor de enlaces
desde la aplicación.

// pdfmake y sus fuentes pesan ~1,5 MB: se descargan solo la primera vez
// que se genera un PDF, no al abrir la aplicación.
let pdfMakePromesa = null;

export function obtenerPdfMake() {
  if (!pdfMakePromesa) {
    pdfMakePromesa = Promise.all([
      import('pdfmake/build/pdfmake'),
      import('pdfmake/build/vfs_fonts'),
    ]).then(([modPdf, modFuentes]) => {
      const pdfMake = modPdf.default ?? modPdf;
      const fuentes = modFuentes.default ?? modFuentes;
      // pdfmake 0.3 registra las fuentes con addVirtualFileSystem (asignar .vfs ya no tiene efecto)
      if (typeof pdfMake.addVirtualFileSystem === 'function') pdfMake.addVirtualFileSystem(fuentes);
      else pdfMake.vfs = fuentes;
      return pdfMake;
    }).catch((error) => {
      pdfMakePromesa = null; // permite reintentar si falló la descarga
      throw error;
    });
  }
  return pdfMakePromesa;
}

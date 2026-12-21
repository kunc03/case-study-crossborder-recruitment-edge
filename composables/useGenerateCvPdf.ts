export const useGenerateCvPdf = () => {
  const getPdfOptions = (fileName: string) => ({
    margin: 0,
    filename: `${fileName}.pdf`,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      letterRendering: true,
      logging: false,
    },
    jsPDF: {
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait' as const,
    },
    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
  });

  const generatePdf = async (elementId: string, fileName: string = 'CV_履歴書') => {
    const html2pdf = (await import('html2pdf.js')).default;
    const element = document.getElementById(elementId);
    if (!element) return;
    await html2pdf().set(getPdfOptions(fileName)).from(element).save();
  };

  const getPdfBlob = async (elementId: string, fileName: string = 'CV_履歴書'): Promise<Blob | null> => {
    const html2pdf = (await import('html2pdf.js')).default;
    const element = document.getElementById(elementId);
    if (!element) return null;
    const blob = await html2pdf().set(getPdfOptions(fileName)).from(element).output('blob');
    return blob;
  };

  return { generatePdf, getPdfBlob };
};

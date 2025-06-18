export function browserDownload(json: any): void {
  const fileOutputLink: HTMLAnchorElement = document.createElement('a');

  let filename: string | null = window.prompt('Insert output filename', `output${Date.now()}.json`);
  if (!filename) return;

  const output: string = JSON.stringify(json);
  const data: Blob = new Blob([output], { type: 'application/json' });
  const url: string = window.URL.createObjectURL(data);

  fileOutputLink.setAttribute('download', filename);
  fileOutputLink.href = url;
  fileOutputLink.style.display = 'none';

  document.body.appendChild(fileOutputLink);
  fileOutputLink.click();
  document.body.removeChild(fileOutputLink);
}

export function browserUpload(): Promise<string | ArrayBuffer | null> {
  return new Promise((resolve, reject) => {
    const fileInput: HTMLInputElement = document.createElement('input');
    fileInput.type = 'file';

    fileInput.addEventListener('change', (event: Event) => {
      const target = event.target as HTMLInputElement;
      const file: File | null = target.files ? target.files[0] : null;

      if (!file) {
        reject(new Error('No file selected'));
        return;
      }

      const reader: FileReader = new FileReader();

      reader.addEventListener('load', (fileEvent: ProgressEvent<FileReader>) => {
        resolve(fileEvent.target?.result ?? null);
      });

      reader.readAsText(file);
    });

    // Автоматически открыть диалог выбора файла
    fileInput.click();
  });
}

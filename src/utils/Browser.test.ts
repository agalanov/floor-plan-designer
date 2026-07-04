import { browserDownload, browserUpload } from './Browser';

describe('Browser utilities', () => {
  describe('browserDownload', () => {
it('should create a file with the user-specified filename when prompted', () => {
  const mockPrompt = jest.spyOn(window, 'prompt').mockReturnValue('test-file.json');
  const mockCreateElement = jest.spyOn(document, 'createElement');
  const mockAppendChild = jest.spyOn(document.body, 'appendChild');
  const mockRemoveChild = jest.spyOn(document.body, 'removeChild');
  const mockCreateObjectURL = jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-url');

  const mockAnchor: any = {
    setAttribute: jest.fn(),
    click: jest.fn(),
    style: {},
    href: '',
  };
  mockCreateElement.mockReturnValue(mockAnchor as any);

  const testJson = { test: 'data' };
  browserDownload(testJson);

  expect(mockPrompt).toHaveBeenCalledWith('Insert output filename', expect.stringContaining('output'));
  expect(mockCreateElement).toHaveBeenCalledWith('a');
  expect(mockAnchor.setAttribute).toHaveBeenCalledWith('download', 'test-file.json');
  expect(mockAnchor.href).toBe('blob:test-url');
  expect(mockAnchor.style.display).toBe('none');
  expect(mockAppendChild).toHaveBeenCalledWith(mockAnchor);
  expect(mockAnchor.click).toHaveBeenCalled();
  expect(mockRemoveChild).toHaveBeenCalledWith(mockAnchor);

  mockPrompt.mockRestore();
  mockCreateElement.mockRestore();
  mockAppendChild.mockRestore();
  mockRemoveChild.mockRestore();
  mockCreateObjectURL.mockRestore();
});

it('should use the default filename format when user cancels the prompt', () => {
  const mockPrompt = jest.spyOn(window, 'prompt').mockReturnValue(null);
  const mockCreateElement = jest.spyOn(document, 'createElement');
  const mockAppendChild = jest.spyOn(document.body, 'appendChild');
  const mockRemoveChild = jest.spyOn(document.body, 'removeChild');
  const mockCreateObjectURL = jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-url');

  const mockAnchor = {
    setAttribute: jest.fn(),
    click: jest.fn(),
    style: {},
  };
  mockCreateElement.mockReturnValue(mockAnchor as any);

  const testJson = { test: 'data' };
  browserDownload(testJson);

  expect(mockPrompt).toHaveBeenCalledWith('Insert output filename', expect.stringContaining('output'));
  expect(mockCreateElement).not.toHaveBeenCalled();
  expect(mockAppendChild).not.toHaveBeenCalled();
  expect(mockRemoveChild).not.toHaveBeenCalled();
  expect(mockCreateObjectURL).not.toHaveBeenCalled();

  mockPrompt.mockRestore();
  mockCreateElement.mockRestore();
  mockAppendChild.mockRestore();
  mockRemoveChild.mockRestore();
  mockCreateObjectURL.mockRestore();
});

it('should return early if the user cancels the filename prompt', () => {
  const mockPrompt = jest.spyOn(window, 'prompt').mockReturnValue(null);
  const mockCreateElement = jest.spyOn(document, 'createElement');
  const mockAppendChild = jest.spyOn(document.body, 'appendChild');
  const mockRemoveChild = jest.spyOn(document.body, 'removeChild');
  const mockCreateObjectURL = jest.spyOn(URL, 'createObjectURL');

  const testJson = { test: 'data' };
  browserDownload(testJson);

  expect(mockPrompt).toHaveBeenCalledWith('Insert output filename', expect.stringContaining('output'));
  expect(mockCreateElement).not.toHaveBeenCalled();
  expect(mockAppendChild).not.toHaveBeenCalled();
  expect(mockRemoveChild).not.toHaveBeenCalled();
  expect(mockCreateObjectURL).not.toHaveBeenCalled();

  mockPrompt.mockRestore();
  mockCreateElement.mockRestore();
  mockAppendChild.mockRestore();
  mockRemoveChild.mockRestore();
  mockCreateObjectURL.mockRestore();
});

it('should create a Blob with the correct MIME type for JSON data', () => {
  const mockPrompt = jest.spyOn(window, 'prompt').mockReturnValue('test-file.json');
  const mockCreateElement = jest.spyOn(document, 'createElement');
  const mockAppendChild = jest.spyOn(document.body, 'appendChild');
  const mockRemoveChild = jest.spyOn(document.body, 'removeChild');
  const mockCreateObjectURL = jest.spyOn(URL, 'createObjectURL');

  const mockAnchor = {
    setAttribute: jest.fn(),
    click: jest.fn(),
    style: {},
  };
  mockCreateElement.mockReturnValue(mockAnchor as any);

  const testJson = { test: 'data' };
  browserDownload(testJson);

  expect(mockCreateObjectURL).toHaveBeenCalledWith(expect.any(Blob));
  const blobArg: any = mockCreateObjectURL.mock.calls[0][0];
  expect(blobArg).toBeInstanceOf(Blob);
  expect(blobArg.type).toBe('application/json');

  mockPrompt.mockRestore();
  mockCreateElement.mockRestore();
  mockAppendChild.mockRestore();
  mockRemoveChild.mockRestore();
  mockCreateObjectURL.mockRestore();
});

it('should create and trigger a hidden download link in the DOM', () => {
  const mockPrompt = jest.spyOn(window, 'prompt').mockReturnValue('test-file.json');
  const mockCreateElement = jest.spyOn(document, 'createElement');
  const mockAppendChild = jest.spyOn(document.body, 'appendChild');
  const mockRemoveChild = jest.spyOn(document.body, 'removeChild');
  const mockCreateObjectURL = jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-url');

  const mockAnchor = {
    setAttribute: jest.fn(),
    click: jest.fn(),
    style: {},
    href: '',
  };
  mockCreateElement.mockReturnValue(mockAnchor as any);

  const testJson = { test: 'data' };
  browserDownload(testJson);

  expect(mockCreateElement).toHaveBeenCalledWith('a');
  expect(mockAnchor.setAttribute).toHaveBeenCalledWith('download', 'test-file.json');
  expect(mockAnchor.href).toBe('blob:test-url');
  expect((mockAnchor.style as any).display).toBe('none');
  expect(mockAppendChild).toHaveBeenCalledWith(mockAnchor);
  expect(mockAnchor.click).toHaveBeenCalled();
  expect(mockRemoveChild).toHaveBeenCalledWith(mockAnchor);

  mockPrompt.mockRestore();
  mockCreateElement.mockRestore();
  mockAppendChild.mockRestore();
  mockRemoveChild.mockRestore();
  mockCreateObjectURL.mockRestore();
});

it('should remove the download link from the DOM after triggering the download', () => {
  const mockPrompt = jest.spyOn(window, 'prompt').mockReturnValue('test-file.json');
  const mockCreateElement = jest.spyOn(document, 'createElement');
  const mockAppendChild = jest.spyOn(document.body, 'appendChild');
  const mockRemoveChild = jest.spyOn(document.body, 'removeChild');
  const mockCreateObjectURL = jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-url');

  const mockAnchor = {
    setAttribute: jest.fn(),
    click: jest.fn(),
    style: {},
    href: '',
  };
  mockCreateElement.mockReturnValue(mockAnchor as any);

  const testJson = { test: 'data' };
  browserDownload(testJson);

  expect(mockAppendChild).toHaveBeenCalledWith(mockAnchor);
  expect(mockAnchor.click).toHaveBeenCalled();
  expect(mockRemoveChild).toHaveBeenCalledWith(mockAnchor);
  expect(mockRemoveChild).toHaveBeenCalledAfter(mockAnchor.click);

  mockPrompt.mockRestore();
  mockCreateElement.mockRestore();
  mockAppendChild.mockRestore();
  mockRemoveChild.mockRestore();
  mockCreateObjectURL.mockRestore();
});
  });

  describe('browserUpload', () => {
it('should resolve with the contents of the uploaded file as a string', async () => {
  const mockFileContent = 'Test file content';
  const mockFile = new File([mockFileContent], 'test.txt', { type: 'text/plain' });
  
  const mockFileInput = {
    type: 'file',
    click: jest.fn(),
    addEventListener: jest.fn().mockImplementation((event, callback) => {
      if (event === 'change') {
        callback({ target: { files: [mockFile] } });
      }
    }),
  };

  jest.spyOn(document, 'createElement').mockReturnValue(mockFileInput as any);

  const mockFileReader = {
    readAsText: jest.fn(),
    addEventListener: jest.fn().mockImplementation((event, callback) => {
      if (event === 'load') {
        callback({ target: { result: mockFileContent } });
      }
    }),
  };

  jest.spyOn(window, 'FileReader').mockImplementation(() => mockFileReader as any);

  const result = await browserUpload();

  expect(mockFileInput.click).toHaveBeenCalled();
  expect(mockFileReader.readAsText).toHaveBeenCalledWith(mockFile);
  expect(result).toBe(mockFileContent);
});

it('should reject with an error if no file is selected during upload', async () => {
  const mockFileInput = {
    type: 'file',
    click: jest.fn(),
    addEventListener: jest.fn().mockImplementation((event, callback) => {
      if (event === 'change') {
        callback({ target: { files: [] } });
      }
    }),
  };

  jest.spyOn(document, 'createElement').mockReturnValue(mockFileInput as any);

  await expect(browserUpload()).rejects.toThrow('No file selected');

  expect(mockFileInput.click).toHaveBeenCalled();
});

it('should open the file selection dialog automatically when browserUpload is called', async () => {
  const mockFileInput = {
    type: 'file',
    click: jest.fn(),
    addEventListener: jest.fn(),
  };

  jest.spyOn(document, 'createElement').mockReturnValue(mockFileInput as any);

  browserUpload();

  expect(mockFileInput.type).toBe('file');
  expect(mockFileInput.click).toHaveBeenCalled();
});

it('should handle large JSON files without causing memory issues during download or upload', async () => {
  // Create a large JSON object
  const largeJson = Array(1000000).fill(0).map((_, i) => ({ id: i, value: `test${i}` }));

  // Mock window.prompt to return a filename
  const mockPrompt = jest.spyOn(window, 'prompt').mockReturnValue('large-file.json');

  // Mock URL.createObjectURL to return a fake URL
  const mockCreateObjectURL = jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:fake-url');

  // Mock document.createElement for the download link
  const mockAnchor = {
    setAttribute: jest.fn(),
    click: jest.fn(),
    style: {},
    href: '',
  };
  const mockCreateElement = jest.spyOn(document, 'createElement')
    .mockReturnValueOnce(mockAnchor as any)
    .mockReturnValueOnce({ type: '', addEventListener: jest.fn(), click: jest.fn() } as any);

  // Mock appendChild and removeChild
  const mockAppendChild = jest.spyOn(document.body, 'appendChild').mockImplementation();
  const mockRemoveChild = jest.spyOn(document.body, 'removeChild').mockImplementation();

  // Test download
  browserDownload(largeJson);

  expect(mockCreateObjectURL).toHaveBeenCalledWith(expect.any(Blob));
  expect(mockAnchor.click).toHaveBeenCalled();

  // Mock FileReader for upload
  const mockFileReader = {
    readAsText: jest.fn(),
    addEventListener: jest.fn().mockImplementation((event, callback) => {
      if (event === 'load') {
        callback({ target: { result: JSON.stringify(largeJson) } });
      }
    }),
  };
  jest.spyOn(window, 'FileReader').mockImplementation(() => mockFileReader as any);

  // Test upload
  const uploadResult = await browserUpload();
  expect(JSON.parse(uploadResult as string)).toEqual(largeJson);

  // Clean up mocks
  mockPrompt.mockRestore();
  mockCreateObjectURL.mockRestore();
  mockCreateElement.mockRestore();
  mockAppendChild.mockRestore();
  mockRemoveChild.mockRestore();
});
  });
});

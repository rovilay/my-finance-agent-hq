/* global afterEach, beforeEach, describe, expect, it, jest */
import { CipherUtil, KmsService } from '@hq/encryption';
import { GcsService } from '../document/gcs.service';
import { GeminiService } from './gemini.service';

jest.mock('../document/gcs.service', () => ({
  GcsService: class GcsService {},
}));
jest.mock(
  'src/config/env',
  () => ({
    envConfig: { KEY: 'envConfig' },
  }),
  { virtual: true },
);

describe('GeminiService', () => {
  const mockConfig = { AI_API_KEY: 'test-key' } as any;
  const mockKmsService = {
    unwrapKey: jest.fn(),
  } as unknown as KmsService;
  const mockGcsService = {
    download: jest.fn(),
  } as unknown as GcsService;

  let service: GeminiService;

  const validT4Extraction = {
    documentType: 'T4',
    taxYear: null,
    employerName: null,
    employerAccountNumber: null,
    provinceOfEmployment: null,
    sin: null,
    employmentCode: null,
    employmentIncome: null,
    incomeTaxDeducted: null,
    cppContributions: null,
    cpp2Contributions: null,
    eiPremiums: null,
    rppContributions: null,
    pensionAdjustment: null,
    rppOrDrspNumber: null,
    cppPensionableEarnings: null,
    eiInsurableEarnings: null,
    unionDues: null,
    employerHealthPremiums: null,
    otherTaxableAllowances: null,
    dentalBenefitsCode: null,
    otherBoxes: [],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new GeminiService(mockConfig, mockKmsService, mockGcsService);
    mockKmsService.unwrapKey = jest.fn().mockResolvedValue(Buffer.alloc(32, 1));
    mockGcsService.download = jest.fn().mockResolvedValue(Buffer.from('blob'));
    jest
      .spyOn(CipherUtil, 'decrypt')
      .mockReturnValue(Buffer.from('decrypted-file'));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('retries once when first extraction output fails schema validation', async () => {
    const detectionGenerate = jest.fn().mockResolvedValue({
      response: { text: () => '{"documentType":"T4"}' },
    });
    const extractionGenerate = jest
      .fn()
      .mockResolvedValueOnce({
        response: { text: () => '{"documentType":"T4"}' },
      })
      .mockResolvedValueOnce({
        response: { text: () => JSON.stringify(validT4Extraction) },
      });

    (service as any).genAI = {
      getGenerativeModel: jest
        .fn()
        .mockImplementation(({ systemInstruction }) =>
          String(systemInstruction).includes('document classifier')
            ? { generateContent: detectionGenerate }
            : { generateContent: extractionGenerate },
        ),
    };

    const result = await service.extractTaxData(
      'doc-1',
      'wrapped-key',
      'path/to/file',
      'application/pdf',
    );

    expect(extractionGenerate).toHaveBeenCalledTimes(2);
    expect(result.documentType).toBe('T4');
  });

  it('maps safety failures to unsupported_type', async () => {
    const detectionGenerate = jest.fn().mockResolvedValue({
      response: { text: () => '{"documentType":"T4"}' },
    });
    const extractionGenerate = jest
      .fn()
      .mockRejectedValue(new Error('SAFETY BLOCKED'));

    (service as any).genAI = {
      getGenerativeModel: jest
        .fn()
        .mockImplementation(({ systemInstruction }) =>
          String(systemInstruction).includes('document classifier')
            ? { generateContent: detectionGenerate }
            : { generateContent: extractionGenerate },
        ),
    };

    await expect(
      service.extractTaxData(
        'doc-2',
        'wrapped-key',
        'path/to/file',
        'application/pdf',
      ),
    ).rejects.toMatchObject({
      reason: 'unsupported_type',
    });
  });

  it('fails with values_unreadable when malformed typed payload persists after retry', async () => {
    const malformedT4Payload = {
      documentType: 'T4',
      taxYear: null,
      employerName: null,
      employerAccountNumber: null,
      provinceOfEmployment: null,
      sin: null,
      employmentCode: '29',
      employmentIncome: '85000.10',
      incomeTaxDeducted: null,
      cppContributions: null,
      cpp2Contributions: null,
      eiPremiums: null,
      rppContributions: null,
      pensionAdjustment: null,
      rppOrDrspNumber: null,
      cppPensionableEarnings: null,
      eiInsurableEarnings: null,
      unionDues: null,
      employerHealthPremiums: null,
      otherTaxableAllowances: null,
      dentalBenefitsCode: null,
      otherBoxes: [],
    };

    const detectionGenerate = jest.fn().mockResolvedValue({
      response: { text: () => '{"documentType":"T4"}' },
    });
    const extractionGenerate = jest.fn().mockResolvedValue({
      response: { text: () => JSON.stringify(malformedT4Payload) },
    });

    (service as any).genAI = {
      getGenerativeModel: jest
        .fn()
        .mockImplementation(({ systemInstruction }) =>
          String(systemInstruction).includes('document classifier')
            ? { generateContent: detectionGenerate }
            : { generateContent: extractionGenerate },
        ),
    };

    await expect(
      service.extractTaxData(
        'doc-3',
        'wrapped-key',
        'path/to/file',
        'application/pdf',
      ),
    ).rejects.toMatchObject({
      reason: 'values_unreadable',
    });
    expect(extractionGenerate).toHaveBeenCalledTimes(2);
  });
});

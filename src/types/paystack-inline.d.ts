declare module '@paystack/inline-js' {
  interface PaystackSuccessTransaction {
    reference?: string;
    trans?: string;
    status?: string;
    message?: string;
  }

  interface PaystackResumeCallbacks {
    onSuccess?: (transaction: PaystackSuccessTransaction) => void;
    onCancel?: () => void;
    onClose?: () => void;
    onError?: (error: { message?: string }) => void;
    onLoad?: () => void;
  }

  export default class PaystackPop {
    resumeTransaction(accessCode: string, callbacks?: PaystackResumeCallbacks): void;
  }
}

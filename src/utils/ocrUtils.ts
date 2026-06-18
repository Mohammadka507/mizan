import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

export interface ReceiptData {
  amount: number;
  date: string;
  store: string;
  items?: string[];
  total?: number;
  tax?: number;
}

export async function scanReceipt(): Promise<ReceiptData | null> {
  try {
    await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.Uri,
      source: CameraSource.Camera
    });

    // In a real implementation, you would send the image to an OCR service
    const amount = prompt('Enter amount from receipt:', '0');
    const store = prompt('Enter store name:', '');
    
    if (amount && store && parseFloat(amount) > 0) {
      return {
        amount: parseFloat(amount),
        date: new Date().toISOString().split('T')[0],
        store: store,
        items: []
      };
    }
    
    return null;
  } catch (error) {
    console.error('Camera error:', error);
    return null;
  }
}
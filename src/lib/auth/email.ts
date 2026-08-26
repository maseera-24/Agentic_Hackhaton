export interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface IEmailProvider {
  sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }>;
}

/**
 * Mock Email Provider for local development & hackathon demo.
 * Logs cleanly to terminal and returns mock success.
 */
export class MockEmailProvider implements IEmailProvider {
  async sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string }> {
    const isDev = process.env.NODE_ENV !== 'production' || process.env.MOCK_EMAIL_MODE === 'true';

    if (isDev) {
      console.log('\n=============================================');
      console.log('📬 [EMAIL DISPATCH - MOCK DEV MODE]');
      console.log(`TO: ${options.to}`);
      console.log(`SUBJECT: ${options.subject}`);
      console.log(`MESSAGE:\n${options.text}`);
      console.log('=============================================\n');
    }

    return {
      success: true,
      messageId: `mock_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    };
  }
}

/**
 * Production Email Provider interface (ready to be wired to Resend/SendGrid/SMTP).
 */
export class ProductionEmailProvider implements IEmailProvider {
  async sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
    // If not configured, fallback to mock in demo/dev mode
    if (process.env.MOCK_EMAIL_MODE === 'true') {
      const mock = new MockEmailProvider();
      return mock.sendEmail(options);
    }

    // Extensible email provider implementation
    console.log(`[PROD EMAIL] Sending to ${options.to}`);
    return { success: true, messageId: `prod_${Date.now()}` };
  }
}

export const emailProvider: IEmailProvider =
  process.env.MOCK_EMAIL_MODE === 'false'
    ? new ProductionEmailProvider()
    : new MockEmailProvider();

export async function sendOtpEmail(email: string, otp: string, role: string): Promise<boolean> {
  const roleName = role === 'OFFICER' ? 'Placement Officer' : 'Student';
  const res = await emailProvider.sendEmail({
    to: email,
    subject: `Your PLACEMENT AI Login Code: ${otp}`,
    text: `Hello,\n\nYour 6-digit verification code for logging into PLACEMENT AI as ${roleName} is: ${otp}\n\nThis code will expire in 5 minutes.\nIf you did not request this login, please ignore this email.\n\n— The PLACEMENT AI Team`,
  });

  return res.success;
}

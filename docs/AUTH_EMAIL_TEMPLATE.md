# StudioDesk Auth Email Template

Paste this into **Supabase Dashboard → Authentication → Email Templates → Confirm signup**.

**Subject:** Confirm your email to join StudioDesk

**HTML body:**

```html
<div style="margin:0;padding:40px 16px;background:#f5f4f0;font-family:Arial,Helvetica,sans-serif;color:#242722;">
  <div style="max-width:560px;margin:0 auto;background:#fffefa;border:1px solid #e7e6df;border-radius:12px;overflow:hidden;">
    <div style="padding:28px 34px;background:#293a32;color:#fff;">
      <div style="font-size:18px;font-weight:700;letter-spacing:-.4px;">StudioDesk</div>
      <div style="margin-top:7px;font-size:9px;letter-spacing:1.7px;color:#c6d4c9;">CREATIVE OPERATIONS</div>
    </div>
    <div style="padding:38px 34px 34px;">
      <div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#587361;">ONE LAST STEP</div>
      <h1 style="margin:12px 0 12px;font-size:27px;line-height:1.25;letter-spacing:-.8px;font-weight:700;color:#242722;">Confirm your email address.</h1>
      <p style="margin:0;color:#73786f;font-size:14px;line-height:1.8;">Thanks for creating a StudioDesk account. Confirm this email address to finish setting up your workspace.</p>
      <div style="margin:28px 0;">
        <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 22px;border-radius:7px;background:#293a32;color:#fff;text-decoration:none;font-size:13px;font-weight:700;">Confirm email address &rarr;</a>
      </div>
      <p style="margin:0;color:#858a80;font-size:12px;line-height:1.7;">If the button doesn't work, copy and paste this link into your browser:</p>
      <p style="margin:9px 0 0;word-break:break-all;font-size:11px;line-height:1.6;"><a href="{{ .ConfirmationURL }}" style="color:#49685d;">{{ .ConfirmationURL }}</a></p>
      <div style="height:1px;margin:28px 0;background:#e9e8e1;"></div>
      <p style="margin:0;color:#92968c;font-size:11px;line-height:1.7;">If you didn't create a StudioDesk account, you can safely ignore this email. No account will be accessible without confirming its email address.</p>
    </div>
    <div style="padding:17px 34px;background:#faf9f5;border-top:1px solid #e9e8e1;color:#a0a49a;font-size:9px;letter-spacing:1.2px;">STUDIODESK &nbsp;·&nbsp; A CLEARER WAY TO CREATE</div>
  </div>
</div>
```

## Required redirect setting

The app sends new signups to:

`https://studiodesk-delta.vercel.app/email-confirmed`

Add this exact URL to **Authentication → URL Configuration → Redirect URLs**. Keep the existing Site URL and other required redirect entries.

## Notes

- Keep the `{{ .ConfirmationURL }}` variable intact. Supabase generates the one-time confirmation URL.
- This template is for the **Confirm signup** email only.
- The app handles Supabase's `over_email_send_rate_limit` response (HTTP 429) by showing a clear message and a Google sign-up fallback.
- Supabase's built-in email service has a low project-wide hourly limit. To send confirmation emails reliably to users outside the project team, configure a custom SMTP provider in **Authentication → SMTP Settings**. Do not disable email confirmation as a workaround.
- Test with a new email address after saving the template and redirect URL.

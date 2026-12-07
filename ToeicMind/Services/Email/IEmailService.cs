namespace ToeicMind.Services.Email;

public interface IEmailService
{
    Task SendPasswordResetOtpAsync(string toEmail, string otp);
}

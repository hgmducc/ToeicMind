using Google.Apis.Auth;

namespace ToeicMind.Services.Auth;

public interface IGoogleAuthService
{
    Task<GoogleJsonWebSignature.Payload?> ValidateTokenAsync(string idToken);
}

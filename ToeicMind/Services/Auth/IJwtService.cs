namespace ToeicMind.Services.Auth;

public interface IJwtService
{
    (string Token, DateTime ExpiresAt) GenerateToken(Users user);
    (string Token, string TokenHash, DateTime ExpiresAt) GenerateRefreshToken();
    string HashToken(string token);
}

namespace ToeicMind.Repositories.AdminUsers;

// ActiveSessionCount = số refresh token còn hiệu lực
public record UserWithSessions(Users User, int ActiveSessionCount);

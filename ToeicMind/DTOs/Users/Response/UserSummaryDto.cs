namespace ToeicMind.DTOs.Users.Response;

public class UserSummaryDto
{
    public int Total { get; set; }
    public int Admins { get; set; }
    public int Learners { get; set; }
    public int Locked { get; set; }
}

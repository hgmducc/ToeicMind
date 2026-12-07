namespace ToeicMind.DTOs.Dashboard.Response;

public class AdminDashboardDto
{
    public DashboardSummaryDto Summary { get; set; } = new();
    public List<ActivityPointDto> Activity { get; set; } = [];
    public List<ExamStatDto> PopularExams { get; set; } = [];
    public List<QuestionStatDto> HardestQuestions { get; set; } = [];
}

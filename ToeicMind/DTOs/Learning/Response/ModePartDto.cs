namespace ToeicMind.DTOs.Learning.Response;

public class ModePartDto
{
    public byte PartNo { get; set; }
    public string PartName { get; set; } = string.Empty;
    public string Skill { get; set; } = string.Empty;
    public int QuestionCount { get; set; }

    // Số câu × giây mỗi câu
    public int SuggestedSeconds { get; set; }
    public List<GroupOutlineDto> Groups { get; set; } = [];
}

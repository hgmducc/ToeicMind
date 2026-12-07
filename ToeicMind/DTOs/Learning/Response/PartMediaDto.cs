namespace ToeicMind.DTOs.Learning.Response;

public class PartMediaDto
{
    public int ExamId { get; set; }
    public byte PartNo { get; set; }
    public List<GroupMediaDto> Groups { get; set; } = [];
}

public class GroupMediaDto
{
    public int GroupId { get; set; }
    public List<PlayMediaDto> Media { get; set; } = [];
}

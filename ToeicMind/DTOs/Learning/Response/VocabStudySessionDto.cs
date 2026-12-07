namespace ToeicMind.DTOs.Learning.Response;

public class VocabStudySessionDto
{
    public List<VocabCardDto> Cards { get; set; } = [];
    public int DueTotal { get; set; }
    public int NewTotal { get; set; }
    public List<VocabChoiceDto> Pool { get; set; } = [];
}

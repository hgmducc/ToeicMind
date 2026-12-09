namespace ToeicMind.Repositories.Learning;

public record PlacementPoolRow(int GroupId, int ExamId, byte PartNo, byte? LevelNo, int QuestionCount, int CategoryId);

public record PlacementGroupLink(
    int PlacementTestId,
    int GroupId,
    short SortOrder,
    byte PartNo,
    int QuestionCount,
    bool Live
);

public record PlacementAttemptRow(
    int AttemptId,
    int? PlacementTestId,
    string? Title,
    DateTime? SubmittedAt,
    short TotalQuestions,
    short? CorrectCount,
    short? ListeningScaled,
    short? ReadingScaled,
    short? TotalScaled
);

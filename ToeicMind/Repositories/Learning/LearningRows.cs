using ToeicMind.DTOs.Exams.Response;

namespace ToeicMind.Repositories.Learning;

public record ScopeQuestion(int QuestionId, int GroupId, byte PartNo, short QuestionNo);

public record AnswerRow(
    long AttemptAnswerId,
    int QuestionId,
    int GroupId,
    byte PartNo,
    short QuestionNo,
    int? SelectedOptionId,
    bool? IsCorrect,
    int CorrectOptionId
);

public record AnswerTarget(
    long AttemptAnswerId,
    int? SelectedOptionId,
    bool? IsCorrect,
    int CorrectOptionId,
    bool OptionBelongsToQuestion
);

public record FeedbackSource(
    string? Explanation,
    string? OptionExplanations,
    string? TranscriptEn,
    string? TranslationVi,
    List<QuestionVocabularyDto> Vocabularies
);

public record GradedAttempt(
    string Status,
    DateTime SubmittedAt,
    bool IsAutoSubmitted,
    int DurationSeconds,
    short CorrectCount,
    short? ListeningScaled,
    short? ReadingScaled,
    short? TotalScaled,
    IReadOnlyCollection<long> CorrectAnswerIds
);

public record LearnerTotals(
    int TotalAttempts,
    int SubmittedAttempts,
    int AbandonedAttempts,
    int AnsweredQuestions,
    int CorrectAnswers,
    int? BestTotalScaled,
    int? LastTotalScaled,
    int SavedWords,
    int ReportCount
)
{
    public double AccuracyPercent =>
        AnsweredQuestions == 0 ? 0 : Math.Round(100.0 * CorrectAnswers / AnsweredQuestions, 1);
}

// VipOnly theo quyền Nghe/Đọc của bộ đề
public record BankQuestionRow(
    int QuestionId,
    int GroupId,
    int CategoryId,
    byte? LevelNo,
    bool Practiced,
    bool? LastCorrect,
    bool VipOnly
);

public record LearnerQuestionRow(
    int QuestionId,
    byte PartNo,
    int CategoryId,
    byte? LevelNo,
    bool Practiced,
    bool? LastCorrect,
    bool VipOnly
);

// null = không lọc
public record BankScope(byte PartNo, byte? LevelNo, IReadOnlyCollection<int>? CategoryIds);

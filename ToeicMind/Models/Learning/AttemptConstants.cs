namespace ToeicMind.Models.Learning;

public static class AttemptMode
{
    public const string Exam = "EXAM";
    public const string Practice = "PRACTICE";
}

public static class AttemptScope
{
    public const string Full = "FULL";
    public const string Listening = "LISTENING";
    public const string Reading = "READING";
    public const string Part = "PART";
    public const string Bank = "BANK";
    public const string Placement = "PLACEMENT";
}

public static class AttemptStatus
{
    public const string InProgress = "IN_PROGRESS";
    public const string Submitted = "SUBMITTED";
    public const string Abandoned = "ABANDONED";
    public const string Error = "ERROR";
}

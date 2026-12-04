using FluentValidation;

namespace GlucoTrack.Application.Common;

public sealed record PagedResponse<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);

internal static class Paging
{
    public const int DefaultPageSize = 50;
    public const int MaximumPageSize = 100;

    public static void PageRules<T>(this AbstractValidator<T> validator, Func<T, int> page, Func<T, int> pageSize)
    {
        validator.RuleFor(r => page(r)).GreaterThanOrEqualTo(1).OverridePropertyName("page");
        validator.RuleFor(r => pageSize(r)).InclusiveBetween(1, MaximumPageSize).OverridePropertyName("pageSize");
    }
}

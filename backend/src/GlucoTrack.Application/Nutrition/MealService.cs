using GlucoTrack.Domain.Profiles;
using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Common;
using GlucoTrack.Application.Profiles;
using GlucoTrack.Domain.Nutrition;

namespace GlucoTrack.Application.Nutrition;

/// <summary>Meals of the signed-in user. Records what was eaten; never suggests insulin or treatment.</summary>
public sealed class MealService(
    ICurrentUser currentUser,
    IMealRepository meals,
    ProfileService profiles,
    IUnitOfWork unitOfWork,
    TimeProvider time)
{
    public async Task<PagedResponse<MealResponse>> ListAsync(MealListRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var filter = new MealFilter(request.From?.ToUniversalTime(), request.To?.ToUniversalTime(), request.Page, request.PageSize);
        var (items, total) = await meals.ListAsync(currentUser.UserId, filter, cancellationToken).ConfigureAwait(false);
        return new PagedResponse<MealResponse>([.. items.Select(ToResponse)], request.Page, request.PageSize, total);
    }

    public async Task<MealResponse?> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var meal = await meals.FindAsync(currentUser.UserId, id, cancellationToken).ConfigureAwait(false);
        return meal is null ? null : ToResponse(meal);
    }

    public async Task<MealResponse> CreateAsync(SaveMealRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var meal = Meal.Log(currentUser.UserId, request.EatenAt, request.Type, request.Note, ToItems(request), time.GetUtcNow());
        meals.Add(meal);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return ToResponse(meal);
    }

    public async Task<MealResponse?> UpdateAsync(Guid id, SaveMealRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var meal = await meals.FindAsync(currentUser.UserId, id, cancellationToken).ConfigureAwait(false);
        if (meal is null)
        {
            return null;
        }

        meal.Change(request.EatenAt, request.Type, request.Note, ToItems(request), time.GetUtcNow());
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return ToResponse(meal);
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var meal = await meals.FindAsync(currentUser.UserId, id, cancellationToken).ConfigureAwait(false);
        if (meal is null)
        {
            return false;
        }

        meals.Remove(meal);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return true;
    }

    /// <summary>Nutrient totals for one local day (default: today in the user's time zone).</summary>
    public async Task<DailyNutritionResponse> GetDailyTotalsAsync(DailyNutritionRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var profile = await profiles.GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        return await GetDailyTotalsAsync(request, profile, cancellationToken).ConfigureAwait(false);
    }

    /// <summary>Daily totals for a profile the caller has already loaded (saves a query).</summary>
    internal async Task<DailyNutritionResponse> GetDailyTotalsAsync(DailyNutritionRequest request, HealthProfile profile, CancellationToken cancellationToken)
    {
        var zone = UserTime.Resolve(profile.TimeZone);
        var date = request.Date ?? UserTime.LocalDate(time.GetUtcNow(), zone);
        var from = UserTime.StartOfDayUtc(date, zone);
        var to = UserTime.StartOfDayUtc(date.AddDays(1), zone);
        var list = await meals.ListInPeriodAsync(currentUser.UserId, from, to, cancellationToken).ConfigureAwait(false);

        static decimal? SumKnown(IEnumerable<decimal?> values)
        {
            var known = values.Where(v => v.HasValue).Select(v => v!.Value).ToList();
            return known.Count == 0 ? null : known.Sum();
        }

        return new DailyNutritionResponse(
            date,
            zone.Id,
            list.Count,
            list.Sum(m => m.TotalCarbohydratesGrams),
            SumKnown(list.Select(m => m.TotalProteinGrams)),
            SumKnown(list.Select(m => m.TotalFatGrams)),
            SumKnown(list.Select(m => m.TotalEnergyKcal)));
    }

    private static List<MealItem> ToItems(SaveMealRequest request) =>
        [.. (request.Items ?? []).Select(i => MealItem.Create(i.Name, i.AmountGrams, i.CarbohydratesGrams, i.ProteinGrams, i.FatGrams, i.EnergyKcal))];

    internal static MealResponse ToResponse(Meal m) =>
        new(
            m.Id,
            m.EatenAtUtc,
            m.Type,
            m.Note,
            [.. m.Items.Select(i => new MealItemDto(i.Name, i.AmountGrams, i.CarbohydratesGrams, i.ProteinGrams, i.FatGrams, i.EnergyKcal))],
            m.TotalCarbohydratesGrams,
            m.TotalProteinGrams,
            m.TotalFatGrams,
            m.TotalEnergyKcal,
            m.CreatedAtUtc,
            m.UpdatedAtUtc);
}

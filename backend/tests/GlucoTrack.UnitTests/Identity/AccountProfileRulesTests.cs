using GlucoTrack.Application.Identity;
using GlucoTrack.Infrastructure.Identity;

namespace GlucoTrack.UnitTests.Identity;

public sealed class AccountProfileRulesTests
{
    [Theory]
    [InlineData("maria", true)]
    [InlineData("maria.k_2010", true)]
    [InlineData("ab", false)]
    [InlineData(".maria", false)]
    [InlineData("maria.", false)]
    [InlineData("ma..ria", false)]
    [InlineData("μαρία", false)]
    [InlineData("Admin", false)]
    [InlineData("this_username_is_far_too_long_for_us", false)]
    public void Usernames(string value, bool valid) => Assert.Equal(valid, AccountProfileRules.IsValidUsername(value));

    [Theory]
    [InlineData("2010-06-15", "2026-06-14", 15)]
    [InlineData("2010-06-15", "2026-06-15", 16)]
    [InlineData("2012-02-29", "2026-02-28", 13)]
    public void Age_is_counted_in_whole_years(string birth, string today, int age) =>
        Assert.Equal(age, AccountProfileRules.AgeOn(DateOnly.Parse(birth, System.Globalization.CultureInfo.InvariantCulture), DateOnly.Parse(today, System.Globalization.CultureInfo.InvariantCulture)));

    [Theory]
    [InlineData("+30 690 000-0000", "+306900000000")]
    [InlineData("  ", null)]
    public void Phone_numbers_are_normalized(string input, string? expected) => Assert.Equal(expected, AccountProfileRules.NormalizePhone(input));

    [Theory]
    [InlineData("password123", false)]
    [InlineData("Password 1234", false)]
    [InlineData("9876543210", false)]
    [InlineData("violet lantern river", true)]
    public async Task Password_strength(string password, bool ok)
    {
        var result = await new StrongPasswordValidator().ValidateAsync(null!, new ApplicationUser { Email = "someone@example.test" }, password);
        Assert.Equal(ok, result.Succeeded);
    }

    [Fact]
    public async Task Password_must_not_contain_personal_details()
    {
        var user = new ApplicationUser { Email = "eleni.p@example.test", FirstName = "Eleni" };
        var result = await new StrongPasswordValidator().ValidateAsync(null!, user, "i am eleni from athens");
        Assert.Contains(result.Errors, e => e.Code == StrongPasswordValidator.ContainsPersonalInfoCode);
    }
}

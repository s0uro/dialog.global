using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GlucoTrack.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddAccountProfile : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "EmailIndex",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.AddColumn<DateOnly>(
                name: "date_of_birth",
                schema: "glucotrack",
                table: "users",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "first_name",
                schema: "glucotrack",
                table: "users",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "guardian_consented_at_utc",
                schema: "glucotrack",
                table: "users",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "guardian_email",
                schema: "glucotrack",
                table: "users",
                type: "character varying(256)",
                maxLength: 256,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "last_name",
                schema: "glucotrack",
                table: "users",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "normalized_username",
                schema: "glucotrack",
                table: "users",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "username",
                schema: "glucotrack",
                table: "users",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_users_normalized_email_unique",
                schema: "glucotrack",
                table: "users",
                column: "normalized_email",
                unique: true,
                filter: "normalized_email IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_users_normalized_username",
                schema: "glucotrack",
                table: "users",
                column: "normalized_username",
                unique: true,
                filter: "normalized_username IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_users_normalized_email_unique",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.DropIndex(
                name: "ix_users_normalized_username",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.DropColumn(
                name: "date_of_birth",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.DropColumn(
                name: "first_name",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.DropColumn(
                name: "guardian_consented_at_utc",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.DropColumn(
                name: "guardian_email",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.DropColumn(
                name: "last_name",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.DropColumn(
                name: "normalized_username",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.DropColumn(
                name: "username",
                schema: "glucotrack",
                table: "users");

            migrationBuilder.CreateIndex(
                name: "EmailIndex",
                schema: "glucotrack",
                table: "users",
                column: "normalized_email");
        }
    }
}

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY . .
RUN dotnet restore NephroCare.sln
RUN dotnet publish src/NephroCare.Api/NephroCare.Api.csproj -c Release -o /app/publish/api --no-restore
RUN dotnet publish src/NephroCare.Hl7Worker/NephroCare.Hl7Worker.csproj -c Release -o /app/publish/hl7 --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS api
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Development
COPY --from=build /app/publish/api .
EXPOSE 8080
ENTRYPOINT ["dotnet", "NephroCare.Api.dll"]

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS hl7
WORKDIR /app
ENV DOTNET_ENVIRONMENT=Production
COPY --from=build /app/publish/hl7 .
ENTRYPOINT ["dotnet", "NephroCare.Hl7Worker.dll"]
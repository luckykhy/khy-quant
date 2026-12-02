# KHY-Quant Orphan Cleanup Script
# Generated: 2026-05-01 21:03:29
# Orphan files to delete: 73

$ErrorActionPreference = "SilentlyContinue"
$base = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "Cleaning up 73 orphan files..." -ForegroundColor Yellow
$deleted = 0
$p = Join-Path $base "backend\scripts\akshare-deep-fix.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\akshare-deep-fix.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\akshare-final-fix.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\akshare-final-fix.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\akshare-ssl-workaround.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\akshare-ssl-workaround.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\akshare-usage-example.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\akshare-usage-example.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\check-cache-data.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\check-cache-data.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\check-db-connection.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\check-db-connection.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\check-hs300.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\check-hs300.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\check-instruments.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\check-instruments.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\clear-kline-cache.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\clear-kline-cache.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\debug-akshare-data.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\debug-akshare-data.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\debug-full-request.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\debug-full-request.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\debug-kline-date-filter.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\debug-kline-date-filter.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\debug-positions.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\debug-positions.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\diagnose-cache-issue.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\diagnose-cache-issue.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\diagnose-cache-read.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\diagnose-cache-read.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\fix-proxy-issue.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\fix-proxy-issue.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\hs300_constituents.csv"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\hs300_constituents.csv" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\optimize-akshare-performance.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\optimize-akshare-performance.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\quick-test-cache.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\quick-test-cache.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\run-kline-cache-migration.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\run-kline-cache-migration.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\run-migration.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\run-migration.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\schedule-data-update.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\schedule-data-update.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\sh000001_history.csv"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\sh000001_history.csv" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-500-error.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-500-error.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-ai-chat-real-data.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-ai-chat-real-data.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-ai-chat-with-data.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-ai-chat-with-data.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-ai-chat.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-ai-chat.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-api-direct.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-api-direct.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-direct.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-direct.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-fix.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-fix.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-index.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-index.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-kline-fix.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-kline-fix.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-kline.bat"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-kline.bat" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-service.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-service.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-ssl-fix.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-ssl-fix.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-timeout.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-timeout.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare-v2.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare-v2.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-akshare.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-akshare.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-api-response.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-api-response.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-api.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-api.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-comprehensive-service-direct.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-comprehensive-service-direct.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-datasource-api.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-datasource-api.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-datasource-test-api.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-datasource-test-api.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-date-issue.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-date-issue.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-detailed-analysis.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-detailed-analysis.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-detailed-report-fix.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-detailed-report-fix.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-failed-sources.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-failed-sources.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-fixed-akshare.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-fixed-akshare.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-frontend-api.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-frontend-api.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-full-history-akshare.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-full-history-akshare.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-full-history-cache.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-full-history-cache.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-full-history-kline.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-full-history-kline.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-index-direct.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-index-direct.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-khyshare-direct.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-khyshare-direct.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-kline-api.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-kline-api.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-kline-date-range.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-kline-date-range.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-kline-with-startdate.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-kline-with-startdate.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-ml-models.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-ml-models.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-mock-direct.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-mock-direct.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-network-connection.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-network-connection.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-positions-api.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-positions-api.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-python-direct.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-python-direct.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-python-full-history.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-python-full-history.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-route.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-route.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-script-path.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-script-path.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-smart-cache.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-smart-cache.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-stock-data.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-stock-data.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-stock-name.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-stock-name.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\test-trading-kline.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\test-trading-kline.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\update-data-from-akshare.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\update-data-from-akshare.js" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\scripts\update-data-from-akshare.py"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\scripts\update-data-from-akshare.py" -ForegroundColor DarkGray }
$p = Join-Path $base "backend\src\controllers\authController.js"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] backend\src\controllers\authController.js" -ForegroundColor DarkGray }
$p = Join-Path $base "frontend\src\views\AgentArchitecture.vue"
if (Test-Path $p) { Remove-Item $p -Force; $deleted++; Write-Host "  [DEL] frontend\src\views\AgentArchitecture.vue" -ForegroundColor DarkGray }

Write-Host ""
Write-Host "Cleanup complete: $deleted / 73 files deleted" -ForegroundColor Green
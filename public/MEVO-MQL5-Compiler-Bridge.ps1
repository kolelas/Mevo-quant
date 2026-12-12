param(
  [int]$Port = 8765,
  [string]$MetaEditorPath = "",
  [string[]]$AllowedOrigin = @()
)

$ErrorActionPreference = "Stop"
$script:BridgeVersion = "1.0.0"
$script:Port = $Port
$script:AllowedOrigins = @(
  "https://mevo-strategy-lab.vercel.app",
  "https://mevo-strategy-lab-blacquebeat-7984.vercel.app",
  "https://mevo-strategy-lab-git-main-blacquebeat-7984.vercel.app",
  "https://mevo-strategy-nb2iehmn5-blacquebeat-7984.vercel.app",
  "http://localhost:3000",
  "http://127.0.0.1:3000"
) + $AllowedOrigin
$script:WorkRoot = Join-Path $env:LOCALAPPDATA "MEVO\StrategyLabCompiler"
$script:TokenDirectory = Join-Path $env:LOCALAPPDATA "MEVO"
$script:TokenPath = Join-Path $script:TokenDirectory "compiler-bridge.token"
$script:MaxRequestBytes = 3MB
$script:MaxSourceChars = 2000000
$script:CompileTimeoutMs = 90000

function Find-MetaEditor {
  param([string]$ExplicitPath)

  if ($ExplicitPath -and (Test-Path -LiteralPath $ExplicitPath -PathType Leaf)) {
    return (Resolve-Path -LiteralPath $ExplicitPath).Path
  }

  $runningTerminals = @(Get-Process -Name "terminal64" -ErrorAction SilentlyContinue)
  foreach ($terminal in $runningTerminals) {
    try {
      $terminalPath = (Get-Process -Id $terminal.Id -ErrorAction Stop).Path
      if ($terminalPath) {
        $candidate = Join-Path (Split-Path -Parent $terminalPath) "metaeditor64.exe"
        if (Test-Path -LiteralPath $candidate) { return $candidate }
      }
    } catch {}
  }

  $registryRoots = @(
    "HKCU:\Software\MetaQuotes\Terminal",
    "HKLM:\SOFTWARE\MetaQuotes\Terminal",
    "HKLM:\SOFTWARE\WOW6432Node\MetaQuotes\Terminal"
  )
  foreach ($registryRoot in $registryRoots) {
    if (-not (Test-Path $registryRoot)) { continue }
    try {
      $keys = @(Get-Item -LiteralPath $registryRoot -ErrorAction SilentlyContinue) + @(Get-ChildItem -LiteralPath $registryRoot -ErrorAction SilentlyContinue)
      foreach ($key in $keys) {
        try {
          $properties = Get-ItemProperty -LiteralPath $key.PSPath -ErrorAction Stop
          foreach ($propertyName in @("Path", "InstallPath", "TerminalPath")) {
            $value = [string]$properties.$propertyName
            if ($value) {
              $candidate = Join-Path $value "metaeditor64.exe"
              if (Test-Path -LiteralPath $candidate) { return $candidate }
            }
          }
        } catch {}
      }
    } catch {}
  }

  $roots = @($env:ProgramFiles, [Environment]::GetEnvironmentVariable("ProgramFiles(x86)"), $env:LOCALAPPDATA) | Where-Object { $_ -and (Test-Path $_) }
  foreach ($root in $roots) {
    foreach ($folderName in @("MetaTrader 5", "MetaTrader 5 Terminal", "MT5", "MetaQuotes")) {
      $candidate = Join-Path (Join-Path $root $folderName) "metaeditor64.exe"
      if (Test-Path -LiteralPath $candidate) { return $candidate }
    }
  }
  return $null
}

function Find-Mql5Root {
  param([string]$EditorPath)

  $editorDirectory = Split-Path -Parent $EditorPath
  $localCandidate = Join-Path $editorDirectory "MQL5"
  if (Test-Path (Join-Path $localCandidate "Include\Trade\Trade.mqh")) {
    return $localCandidate
  }

  $terminalDataRoot = Join-Path $env:APPDATA "MetaQuotes\Terminal"
  if (Test-Path $terminalDataRoot) {
    foreach ($terminalDirectory in Get-ChildItem -LiteralPath $terminalDataRoot -Directory -ErrorAction SilentlyContinue) {
      $candidate = Join-Path $terminalDirectory.FullName "MQL5"
      if (Test-Path (Join-Path $candidate "Include\Trade\Trade.mqh")) {
        return $candidate
      }
    }
  }
  return $null
}

function Get-BridgeToken {
  if (-not (Test-Path $script:TokenDirectory)) {
    New-Item -ItemType Directory -Path $script:TokenDirectory -Force | Out-Null
  }
  if (Test-Path $script:TokenPath) {
    $existing = (Get-Content -LiteralPath $script:TokenPath -Raw).Trim()
    if ($existing.Length -ge 32) { return $existing }
  }
  $bytes = New-Object byte[] 32
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  $value = [Convert]::ToBase64String($bytes).TrimEnd("=").Replace("+", "-").Replace("/", "_")
  [System.IO.File]::WriteAllText($script:TokenPath, $value, [System.Text.Encoding]::ASCII)
  return $value
}

function Read-HttpRequest {
  param([System.IO.Stream]$Stream)

  $headerBuffer = New-Object 'System.Collections.Generic.List[byte]'
  while ($headerBuffer.Count -lt 65536) {
    $nextByte = $Stream.ReadByte()
    if ($nextByte -lt 0) { throw "Client disconnected before sending HTTP headers." }
    [void]$headerBuffer.Add([byte]$nextByte)
    $count = $headerBuffer.Count
    if ($count -ge 4 -and
        $headerBuffer[$count - 4] -eq 13 -and
        $headerBuffer[$count - 3] -eq 10 -and
        $headerBuffer[$count - 2] -eq 13 -and
        $headerBuffer[$count - 1] -eq 10) {
      break
    }
  }
  if ($headerBuffer.Count -ge 65536) { throw "HTTP headers are too large." }

  $headerText = [System.Text.Encoding]::ASCII.GetString($headerBuffer.ToArray())
  $headerLines = $headerText -split ([string][char]13 + [char]10)
  $requestParts = $headerLines[0] -split " "
  if ($requestParts.Count -lt 2) { throw "Invalid HTTP request line." }

  $headers = @{}
  for ($index = 1; $index -lt $headerLines.Count; $index++) {
    $line = $headerLines[$index]
    if (-not $line) { continue }
    $separator = $line.IndexOf(":")
    if ($separator -gt 0) {
      $key = $line.Substring(0, $separator).Trim().ToLowerInvariant()
      $headers[$key] = $line.Substring($separator + 1).Trim()
    }
  }

  $contentLength = 0
  if ($headers.ContainsKey("content-length")) {
    if (-not [int]::TryParse($headers["content-length"], [ref]$contentLength)) {
      throw "Invalid Content-Length header."
    }
  }
  if ($contentLength -gt $script:MaxRequestBytes) { throw "Request body is too large." }

  $bodyBytes = New-Object byte[] $contentLength
  $offset = 0
  while ($offset -lt $contentLength) {
    $readCount = $Stream.Read($bodyBytes, $offset, $contentLength - $offset)
    if ($readCount -le 0) { throw "Client disconnected while sending the request body." }
    $offset += $readCount
  }

  $requestPath = (($requestParts[1] -split "\?")[0])
  return @{
    Method = $requestParts[0].ToUpperInvariant()
    Path = $requestPath
    Headers = $headers
    Body = [System.Text.Encoding]::UTF8.GetString($bodyBytes)
  }
}

function Send-JsonResponse {
  param(
    [System.IO.Stream]$Stream,
    [int]$StatusCode,
    [string]$StatusText,
    [object]$Data,
    [string]$Origin
  )

  $bodyText = ConvertTo-Json -InputObject $Data -Depth 8 -Compress
  $bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($bodyText)
  $nl = [string][char]13 + [char]10
  $headerText = "HTTP/1.1 $StatusCode $StatusText" + $nl +
    "Content-Type: application/json; charset=utf-8" + $nl +
    "Content-Length: $($bodyBytes.Length)" + $nl +
    "Connection: close" + $nl +
    "Cache-Control: no-store" + $nl
  if ($Origin -and ($script:AllowedOrigins -contains $Origin)) {
    $headerText += "Access-Control-Allow-Origin: $Origin" + $nl
    $headerText += "Vary: Origin" + $nl
    $headerText += "Access-Control-Allow-Methods: GET, POST, OPTIONS" + $nl
    $headerText += "Access-Control-Allow-Headers: Authorization, Content-Type" + $nl
    $headerText += "Access-Control-Allow-Private-Network: true" + $nl
    $headerText += "Access-Control-Max-Age: 600" + $nl
  }
  $headerText += $nl
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headerText)
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($bodyBytes.Length -gt 0) { $Stream.Write($bodyBytes, 0, $bodyBytes.Length) }
  $Stream.Flush()
}

function Send-PreflightResponse {
  param([System.IO.Stream]$Stream, [string]$Origin)
  $nl = [string][char]13 + [char]10
  $headerText = "HTTP/1.1 204 No Content" + $nl +
    "Content-Length: 0" + $nl +
    "Connection: close" + $nl
  if ($Origin -and ($script:AllowedOrigins -contains $Origin)) {
    $headerText += "Access-Control-Allow-Origin: $Origin" + $nl
    $headerText += "Vary: Origin" + $nl
    $headerText += "Access-Control-Allow-Methods: GET, POST, OPTIONS" + $nl
    $headerText += "Access-Control-Allow-Headers: Authorization, Content-Type" + $nl
    $headerText += "Access-Control-Allow-Private-Network: true" + $nl
    $headerText += "Access-Control-Max-Age: 600" + $nl
  }
  $headerText += $nl
  $bytes = [System.Text.Encoding]::ASCII.GetBytes($headerText)
  $Stream.Write($bytes, 0, $bytes.Length)
  $Stream.Flush()
}

function Read-CompilerLog {
  param([string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) { return "" }
  $bytes = [System.IO.File]::ReadAllBytes($Path)
  if ($bytes.Length -ge 2 -and $bytes[0] -eq 255 -and $bytes[1] -eq 254) {
    return [System.Text.Encoding]::Unicode.GetString($bytes, 2, $bytes.Length - 2)
  }
  if ($bytes.Length -ge 3 -and $bytes[0] -eq 239 -and $bytes[1] -eq 187 -and $bytes[2] -eq 191) {
    return [System.Text.Encoding]::UTF8.GetString($bytes, 3, $bytes.Length - 3)
  }
  return [System.Text.Encoding]::UTF8.GetString($bytes)
}

function Invoke-Mql5Compile {
  param([object]$Payload)

  if (-not $script:MetaEditorPath -or -not (Test-Path -LiteralPath $script:MetaEditorPath)) {
    throw "MetaEditor64.exe was not found. Start MT5 once and restart this bridge, or start the bridge with -MetaEditorPath 'C:\path\metaeditor64.exe'."
  }
  if (-not $script:Mql5Root -or -not (Test-Path (Join-Path $script:Mql5Root "Include\Trade\Trade.mqh"))) {
    throw "The MT5 MQL5 Include folder was not found. Open MT5 once, then restart the bridge."
  }

  $source = [string]$Payload.source
  if (-not $source -or $source.Length -gt $script:MaxSourceChars) {
    throw "MQL5 source is empty or exceeds the 2,000,000 character limit."
  }

  $baseName = [System.IO.Path]::GetFileNameWithoutExtension([string]$Payload.fileName)
  $baseName = [System.Text.RegularExpressions.Regex]::Replace($baseName, "[^A-Za-z0-9_-]", "_")
  if (-not $baseName) { $baseName = "MEVO_Strategy" }
  if ($baseName.Length -gt 80) { $baseName = $baseName.Substring(0, 80) }

  $jobId = [guid]::NewGuid().ToString("N")
  $jobDirectory = Join-Path $script:WorkRoot $jobId
  New-Item -ItemType Directory -Path $jobDirectory -Force | Out-Null
  $sourcePath = Join-Path $jobDirectory ($baseName + ".mq5")
  $logPath = Join-Path $jobDirectory ($baseName + ".log")
  $compiledPath = Join-Path $jobDirectory ($baseName + ".ex5")
  [System.IO.File]::WriteAllText($sourcePath, $source, (New-Object System.Text.UTF8Encoding($false)))

  $startInfo = New-Object System.Diagnostics.ProcessStartInfo
  $startInfo.FileName = $script:MetaEditorPath
  $startInfo.Arguments = '/compile:"' + $sourcePath + '" /include:"' + $script:Mql5Root + '" /log'
  $startInfo.UseShellExecute = $false
  $startInfo.CreateNoWindow = $true
  $process = New-Object System.Diagnostics.Process
  $process.StartInfo = $startInfo

  try {
    [void]$process.Start()
    if (-not $process.WaitForExit($script:CompileTimeoutMs)) {
      try { $process.Kill() } catch {}
      return @{
        status = "timeout"
        errorCount = $null
        warningCount = $null
        message = "MetaEditor did not finish within 90 seconds. The compile process was stopped."
        log = ""
        compiledFileBase64 = $null
        compiledFileName = $null
      }
    }
  } finally {
    $process.Dispose()
  }

  $waitUntil = (Get-Date).AddSeconds(5)
  while (-not (Test-Path -LiteralPath $logPath) -and (Get-Date) -lt $waitUntil) {
    Start-Sleep -Milliseconds 200
  }
  $log = Read-CompilerLog -Path $logPath
  if (-not $log) {
    return @{
      status = "unknown"
      errorCount = $null
      warningCount = $null
      message = "MetaEditor exited but did not produce a readable compile log. No successful compile is being claimed."
      log = ""
      compiledFileBase64 = $null
      compiledFileName = $null
    }
  }

  $resultLine = [System.Text.RegularExpressions.Regex]::Match(
    $log,
    "Result:\s*(\d+)\s+errors?,\s*(\d+)\s+warnings?",
    [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
  )
  if (-not $resultLine.Success) {
    return @{
      status = "unknown"
      errorCount = $null
      warningCount = $null
      message = "Compile log has no recognised Result summary. Inspect the log; success is not assumed."
      log = $log
      compiledFileBase64 = $null
      compiledFileName = $null
    }
  }

  $errorCount = [int]$resultLine.Groups[1].Value
  $warningCount = [int]$resultLine.Groups[2].Value
  $hasCompiledFile = Test-Path -LiteralPath $compiledPath
  $status = if ($errorCount -eq 0 -and $hasCompiledFile) { "success" } else { "failed" }
  $artifactBase64 = $null
  $artifactName = $null
  if ($status -eq "success") {
    $artifactBytes = [System.IO.File]::ReadAllBytes($compiledPath)
    if ($artifactBytes.Length -le 15MB) {
      $artifactBase64 = [Convert]::ToBase64String($artifactBytes)
      $artifactName = [System.IO.Path]::GetFileName($compiledPath)
    }
  }

  return @{
    status = $status
    errorCount = $errorCount
    warningCount = $warningCount
    message = if ($status -eq "success") { "MetaEditor completed compilation and produced an EX5 file." } else { "MetaEditor reported compilation errors or did not produce an EX5 file." }
    log = $log
    compiledFileBase64 = $artifactBase64
    compiledFileName = $artifactName
  }
}

$script:MetaEditorPath = Find-MetaEditor -ExplicitPath $MetaEditorPath
$script:Mql5Root = if ($script:MetaEditorPath) { Find-Mql5Root -EditorPath $script:MetaEditorPath } else { $null }
$script:Token = Get-BridgeToken
New-Item -ItemType Directory -Path $script:WorkRoot -Force | Out-Null

if (-not $script:MetaEditorPath) {
  Write-Host "MetaEditor was not found automatically. If MT5 is installed, start MT5 and restart this bridge."
} else {
  Write-Host ("MetaEditor: " + $script:MetaEditorPath)
}
if ($script:Mql5Root) {
  Write-Host ("MQL5 includes: " + $script:Mql5Root)
} else {
  Write-Host "MQL5 Include folder not found yet. The bridge will report this until it is available."
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $script:Port)
try {
  $listener.Start()
  Write-Host ""
  Write-Host ("MEVO MetaEditor Bridge " + $script:BridgeVersion + " listening on http://127.0.0.1:" + $script:Port)
  Write-Host "Keep this PowerShell window open while using Strategy Lab."
  Write-Host "Paste this pairing token into Strategy Lab:"
  Write-Host $script:Token
  Write-Host ""
  Write-Host "This bridge listens on this PC only. It compiles source; it does not run an EA or connect to a trading account."

  while ($true) {
    $client = $listener.AcceptTcpClient()
    $stream = $null
    try {
      $client.ReceiveTimeout = 15000
      $client.SendTimeout = 15000
      $stream = $client.GetStream()
      $request = Read-HttpRequest -Stream $stream
      $origin = [string]$request.Headers["origin"]

      if ($origin -and ($script:AllowedOrigins -notcontains $origin)) {
        Send-JsonResponse -Stream $stream -StatusCode 403 -StatusText "Forbidden" -Data @{ error = "ORIGIN_NOT_ALLOWED"; message = "Open Strategy Lab from its official Vercel domain to use the local compiler bridge." } -Origin ""
        continue
      }

      if ($request.Method -eq "OPTIONS") {
        Send-PreflightResponse -Stream $stream -Origin $origin
        continue
      }

      if ($request.Method -notin @("GET", "POST")) {
        Send-JsonResponse -Stream $stream -StatusCode 405 -StatusText "Method Not Allowed" -Data @{ error = "METHOD_NOT_ALLOWED" } -Origin $origin
        continue
      }

      $authHeader = [string]$request.Headers["authorization"]
      if ($authHeader -ne ("Bearer " + $script:Token)) {
        Send-JsonResponse -Stream $stream -StatusCode 401 -StatusText "Unauthorized" -Data @{ error = "INVALID_PAIRING_TOKEN"; message = "The bridge pairing token is missing or incorrect." } -Origin $origin
        continue
      }

      if ($request.Method -eq "GET" -and $request.Path -eq "/health") {
        Send-JsonResponse -Stream $stream -StatusCode 200 -StatusText "OK" -Data @{
          service = "MEVO MetaEditor Bridge"
          version = $script:BridgeVersion
          bridgeReady = $true
          compilerFound = [bool]$script:MetaEditorPath
          compilerPath = $script:MetaEditorPath
          mql5IncludeRoot = $script:Mql5Root
          compileSupported = [bool]($script:MetaEditorPath -and $script:Mql5Root)
        } -Origin $origin
        continue
      }

      if ($request.Method -eq "POST" -and $request.Path -eq "/compile") {
        try {
          $payload = ConvertFrom-Json -InputObject $request.Body
          $result = Invoke-Mql5Compile -Payload $payload
          Send-JsonResponse -Stream $stream -StatusCode 200 -StatusText "OK" -Data $result -Origin $origin
        } catch {
          Send-JsonResponse -Stream $stream -StatusCode 400 -StatusText "Bad Request" -Data @{ error = "COMPILE_REQUEST_FAILED"; message = $_.Exception.Message } -Origin $origin
        }
        continue
      }

      Send-JsonResponse -Stream $stream -StatusCode 404 -StatusText "Not Found" -Data @{ error = "NOT_FOUND"; message = "Unknown bridge endpoint." } -Origin $origin
    } catch {
      try {
        if ($stream) {
          Send-JsonResponse -Stream $stream -StatusCode 400 -StatusText "Bad Request" -Data @{ error = "BRIDGE_REQUEST_FAILED"; message = $_.Exception.Message } -Origin ""
        }
      } catch {}
    } finally {
      if ($stream) { $stream.Dispose() }
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
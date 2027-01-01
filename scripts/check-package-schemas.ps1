# SPDX-FileCopyrightText: 2026 Felipe Fonseca
# SPDX-License-Identifier: AGPL-3.0-only
#Requires -Version 7.4
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$jobs = [Console]::In.ReadToEnd() | ConvertFrom-Json
$invalid = @()
for ($i = 0; $i -lt $jobs.Count; $i++) {
    try {
        $ok = Test-Json -LiteralPath $jobs[$i].file -SchemaFile $jobs[$i].schema -ErrorAction Stop
        if (!$ok) { $invalid += $i }
    } catch {
        # Não imprimir valores nem mensagens brutas do motor de validação.
        $invalid += $i
    }
}
ConvertTo-Json -InputObject @($invalid) -Compress

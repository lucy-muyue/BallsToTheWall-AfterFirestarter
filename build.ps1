param(
  [Parameter(Mandatory)][string]$Game,
  [Parameter(Mandatory)][string]$Wkit
)
$ErrorActionPreference='Stop'
function wk {
  & $Wkit @args
  if ($LASTEXITCODE) { throw "WolvenKit failed: $args" }
}
Push-Location $PSScriptRoot
try {
  $raw="$PWD\work\raw"
  $src="$raw\ep1\quest\minor_quests\mq301\mq301.questphase"
  $pack="$PWD\work\AfterFirestarter"
  $mod="$PWD\dist\archive\pc\mod"
  if (Test-Path work) {throw 'Use a fresh build directory (move work/ aside first)'}
  New-Item -ItemType Directory -Force $raw,$mod | Out-Null
  wk unbundle "$Game\archive\pc\ep1\ep1_2_gamedata.archive" -r '^ep1\\quest\\minor_quests\\mq301\\(mq301|phases\\mq301_01_fireplace)\.questphase$' -o $raw
  if ((Get-FileHash $src).Hash -ne '05030BD2923B599B585733AF7C2E47EE9690DB663BCF931B31431F99E369797D') {
    throw 'Unexpected MQ301 resource. Review the graph before building.'
  }
  wk convert s $raw
  node build.mjs
  if ($LASTEXITCODE) { throw 'Quest generation failed' }
  wk convert d $pack
  if (@(Get-ChildItem $pack -File -Recurse -Filter *.questphase).Count -ne 3) {throw 'Expected three phases'}
  Get-ChildItem $pack -Recurse -Filter '*.questphase.json' | Remove-Item
  wk pack $pack -o $mod
  wk unbundle "$mod\AfterFirestarter.archive" -o "$PWD\work\check"
  wk convert s "$PWD\work\check"
  node verify.mjs
  if ($LASTEXITCODE) {throw 'Archive verification failed'}
  Copy-Item AfterFirestarter.archive.xl $mod
  Compress-Archive "$PWD\dist\archive" "$PWD\dist\AfterFirestarter-0.2.0-alpha.zip" -Force
} finally {
  Pop-Location
}

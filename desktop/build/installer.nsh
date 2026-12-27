; Platus é oferecido em "Abrir com" para estes arquivos.
!macro platusOffer EXT
  WriteRegNone SHELL_CONTEXT "Software\Classes\.${EXT}\OpenWithProgids" "Platus.Book"
!macroend
!macro platusWithdraw EXT
  DeleteRegValue SHELL_CONTEXT "Software\Classes\.${EXT}\OpenWithProgids" "Platus.Book"
!macroend

!macro platusTell ; Explorer hears of it (SHCNE_ASSOCCHANGED)
  System::Call "shell32::SHChangeNotify(i 0x08000000, i 0x1000, p 0, p 0)"
!macroend

!macro customInstall
  WriteRegStr SHELL_CONTEXT "Software\Classes\Platus.Book" "" "Livro"
  WriteRegStr SHELL_CONTEXT "Software\Classes\Platus.Book\DefaultIcon" "" "$appExe,0"
  WriteRegStr SHELL_CONTEXT "Software\Classes\Platus.Book\shell\open\command" "" '"$appExe" "%1"'
  !insertmacro platusOffer "pdf"
  !insertmacro platusOffer "epub"
  !insertmacro platusOffer "txt"
  !insertmacro platusOffer "md"
  !insertmacro platusTell
!macroend

!macro customUnInstall
  !insertmacro platusWithdraw "pdf"
  !insertmacro platusWithdraw "epub"
  !insertmacro platusWithdraw "txt"
  !insertmacro platusWithdraw "md"
  DeleteRegKey SHELL_CONTEXT "Software\Classes\Platus.Book"
  !insertmacro platusTell
!macroend

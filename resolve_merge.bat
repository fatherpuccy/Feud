@echo off
echo Resolving merge conflict...
cd "c:\Users\abdou\Projects\Feud repository"
git add src/pages/FeudPublic.jsx
git commit -m "Resolved merge conflict in FeudPublic.jsx - kept template system changes"
echo.
echo Merge conflict resolved! You can now continue working.
pause

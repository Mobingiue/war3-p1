package.cpath = package.cpath .. [[;C:\Users\Mobingiue\Desktop\Games\War3_1.27a\YDWE_1.32.13\YDWE_1.32.13\bin\modules\?.dll]]
local ffi = require 'ffi'
ffi.cdef[[
    bool SFileOpenArchive(const wchar_t* szMpqName, unsigned long dwPriority, unsigned long dwFlags, uint32_t* phMpq);
    bool SFileCloseArchive(uint32_t hMpq);
    bool SFileOpenFileEx(uint32_t hMpq, const char* szFileName, unsigned long dwSearchScope, uint32_t* phFile);
    unsigned long SFileGetFileSize(uint32_t hFile, unsigned long* pdwFileSizeHigh);
    bool SFileCloseFile(uint32_t hFile);
    bool SFileReadFile(uint32_t hFile, void* lpBuffer, unsigned long dwToRead, unsigned long* pdwRead, void* lpOverlapped);
    int MultiByteToWideChar(unsigned int CodePage, unsigned long dwFlags, const char* lpMultiByteStr, int cbMultiByte, wchar_t* lpWideCharStr, int cchWideChar);
]]
local storm = ffi.load([[C:\Users\Mobingiue\Desktop\Games\War3_1.27a\YDWE_1.32.13\YDWE_1.32.13\bin\StormLib.dll]])
local function u2w(s)
    local n = ffi.C.MultiByteToWideChar(65001, 0, s, #s, nil, 0)
    local buf = ffi.new('wchar_t[?]', n + 1)
    ffi.C.MultiByteToWideChar(65001, 0, s, #s, buf, n)
    buf[n] = 0
    return buf
end
local function openmap(path)
    local h = ffi.new('uint32_t[1]', 0)
    assert(storm.SFileOpenArchive(u2w(path), 0, 0x100, h), 'open archive failed: ' .. path)
    return h[0]
end
local function readfile(h, name)
    local f = ffi.new('uint32_t[1]', 0)
    if not storm.SFileOpenFileEx(h, name, 0, f) then return nil end
    local size = storm.SFileGetFileSize(f[0], nil)
    local buf = ffi.new('uint8_t[?]', size)
    local rd = ffi.new('unsigned long[1]', 0)
    assert(storm.SFileReadFile(f[0], buf, size, rd, nil), 'read failed: ' .. name)
    storm.SFileCloseFile(f[0])
    return ffi.string(buf, tonumber(rd[0]))
end

local hs={}
for i=2,#arg do hs[#hs+1]=openmap(arg[i]) end
for name in io.lines(arg[1]) do local found=false for _,h in ipairs(hs) do if readfile(h,name) then found=true break end end print(found and "OK" or "MISSING",name) end
for _,h in ipairs(hs) do storm.SFileCloseArchive(h) end
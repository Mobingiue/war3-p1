local fs = require 'bee.filesystem'
local stormlib = require 'ffi.stormlib'
local base = require 'backend.base_path'
local command = require 'backend.command'

-- 新单位名称（UTF-8 字面量，脚本文件本身即 UTF-8）
local NEW_NAME = '远古超级狂暴霸王龙'

local function abs(p)
    if not p then
        return nil
    end
    local path = fs.path(p)
    if not path:is_absolute() then
        path = fs.absolute(path, base)
    end
    return path
end

local function i32(buf, pos)
    return string.unpack('l', buf, pos)
end

-- IEEE754 单精度小端打包（不依赖 string.pack 的 float 支持）
local function f32(v)
    if v == 0 or v ~= v then
        return '\0\0\0\0'
    end
    local sign = 0
    if v < 0 then
        sign = 128
        v = -v
    end
    local m, e = v, 0
    while m >= 1 do
        m = m / 2
        e = e + 1
    end
    while m < 0.5 do
        m = m * 2
        e = e - 1
    end
    local exp = e + 126
    if exp <= 0 then
        return '\0\0\0\0'
    end
    if exp >= 255 then
        exp = 254
        m = 0.99999994
    end
    local fr = math.floor((m * 2 - 1) * 8388608 + 0.5)
    if fr >= 8388608 then
        fr = 0
        exp = exp + 1
    end
    local b1 = math.floor(exp / 2)
    local b2 = (exp % 2) * 128 + math.floor(fr / 65536)
    local b3 = math.floor(fr / 256) % 256
    local b4 = fr % 256
    -- 小端输出
    return string.char(b4, b3, b2, b1 + sign)
end

-- 解析 w3u，返回对象列表以及两个 chunk 的 count 位置
local function parse(buf)
    local n = #buf
    local pos = 1
    i32(buf, pos)
    pos = pos + 4
    local objs = {}
    local chunks = {}
    for _ = 1, 2 do
        local cpos = pos
        local count = i32(buf, pos)
        pos = pos + 4
        for _ = 1, count do
            local start = pos
            pos = pos + 8
            local mc = i32(buf, pos)
            pos = pos + 4
            for _ = 1, mc do
                pos = pos + 4
                local vt = i32(buf, pos)
                pos = pos + 4
                if vt == 0 or vt == 1 or vt == 2 then
                    pos = pos + 4
                elseif vt == 3 then
                    local z = buf:find('\0', pos, true)
                    if not z then return nil end
                    pos = z + 1
                else
                    return nil
                end
                pos = pos + 4
            end
            objs[#objs + 1] = {
                start = start,
                stop = pos - 1,
                name = buf:sub(start + 4, start + 7),
            }
        end
        chunks[#chunks + 1] = { count_pos = cpos, count = count }
    end
    return objs, chunks, pos
end

-- 逐 mod 重建对象，repl[mid] = function(vt, tail) -> string
local function rebuild_obj(objbytes, repl)
    local out = { objbytes:sub(1, 12) }
    local mc = i32(objbytes, 9)
    local pos = 13
    for _ = 1, mc do
        local mid = objbytes:sub(pos, pos + 3)
        local vt = i32(objbytes, pos + 4)
        local vstart = pos + 8
        local vend
        if vt == 0 or vt == 1 or vt == 2 then
            vend = vstart + 3
        else
            vend = objbytes:find('\0', vstart, true)
        end
        local tail = objbytes:sub(vend + 1, vend + 4)
        local mstop = vend + 4
        local rep = repl[mid]
        if rep then
            out[#out + 1] = rep(vt, tail)
        else
            out[#out + 1] = objbytes:sub(pos, mstop)
        end
        pos = mstop + 1
    end
    return table.concat(out)
end

local function main()
    local map = abs(command[2])
    local name = command[3]
    local srcid = command[4]
    local newid = command[5]
    local outfile = abs(command[6])
    local usca = tonumber(command[7])
    local ussc = tonumber(command[8])
    local cr = tonumber(command[9])
    local cg = tonumber(command[10])
    local cb = tonumber(command[11])

    local lines = {}
    local a = stormlib.open(map, true)
    if not a then
        lines[1] = 'OPEN_FAILED'
    else
        local buf = a:load_file(name)
        a:close()
        if not buf then
            lines[1] = 'NO_FILE'
        else
            local objs, chunks, endpos = parse(buf)
            if not objs then
                lines[1] = 'PARSE_FAILED'
            elseif endpos ~= #buf + 1 then
                lines[1] = 'PARSE_MISMATCH endpos=' .. endpos .. ' size=' .. #buf
            else
                local src
                for _, o in ipairs(objs) do
                    if o.name == srcid then
                        src = o
                        break
                    end
                end
                if not src then
                    lines[1] = 'SRC_NOT_FOUND ' .. srcid
                else
                    local objbytes = buf:sub(src.start, src.stop)
                    objbytes = objbytes:sub(1, 4) .. newid .. objbytes:sub(9)

                    local repl = {}
                    repl['unam'] = function(vt, tail)
                        return 'unam' .. string.pack('l', 3) .. NEW_NAME .. '\0' .. tail
                    end
                    repl['usca'] = function(vt, tail)
                        return 'usca' .. string.pack('l', 1) .. f32(usca) .. tail
                    end
                    repl['ussc'] = function(vt, tail)
                        return 'ussc' .. string.pack('l', 1) .. f32(ussc) .. tail
                    end
                    repl['uclr'] = function(vt, tail)
                        return 'uclr' .. string.pack('l', 0) .. string.pack('l', cr) .. tail
                    end
                    repl['uclg'] = function(vt, tail)
                        return 'uclg' .. string.pack('l', 0) .. string.pack('l', cg) .. tail
                    end
                    repl['uclb'] = function(vt, tail)
                        return 'uclb' .. string.pack('l', 0) .. string.pack('l', cb) .. tail
                    end

                    local newobj = rebuild_obj(objbytes, repl)

                    -- chunk2 的 count +1
                    local c2 = chunks[2]
                    local head = buf:sub(1, c2.count_pos - 1)
                        .. string.pack('l', c2.count + 1)
                        .. buf:sub(c2.count_pos + 4)

                    local result = head .. newobj
                    local f = assert(io.open(outfile:string(), 'wb'))
                    f:write(result)
                    f:close()

                    lines[#lines + 1] = 'ok'
                    lines[#lines + 1] = 'src=' .. srcid .. ' new=' .. newid
                    lines[#lines + 1] = 'src_bytes=' .. #objbytes .. ' new_bytes=' .. #newobj
                    lines[#lines + 1] = 'chunk2_count=' .. c2.count .. ' -> ' .. (c2.count + 1)
                    lines[#lines + 1] = 'out_size=' .. #result
                end
            end
        end
    end
    local f = assert(io.open((outfile:string():gsub('%.w3u$', '') .. '_log.txt'), 'wb'))
    f:write(table.concat(lines, '\r\n'))
    f:close()
end

return function()
    local ok, err = xpcall(main, debug.traceback)
    if not ok then
        local outfile = abs(command[6])
        local f = io.open((outfile:string():gsub('%.w3u$', '') .. '_log.txt'), 'wb')
        if f then
            f:write('ERROR: ' .. tostring(err))
            f:close()
        end
    end
end

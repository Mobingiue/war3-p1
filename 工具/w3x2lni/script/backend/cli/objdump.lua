local fs = require 'bee.filesystem'
local stormlib = require 'ffi.stormlib'
local base = require 'backend.base_path'
local command = require 'backend.command'
local w3xparser = require 'w3xparser'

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

local function parse(buf, has_level, out)
    local pos = 1
    local n = #buf
    local function i32()
        if pos + 3 > n then return nil end
        local v = string.unpack('l', buf, pos)
        pos = pos + 4
        return v
    end
    if not i32() then return false end
    for _ = 1, 2 do
        local count = i32()
        if not count or count < 0 then return false end
        for _ = 1, count do
            if pos + 7 > n then return false end
            local parent = buf:sub(pos, pos + 3)
            local name = buf:sub(pos + 4, pos + 7)
            pos = pos + 8
            local mc = i32()
            if not mc or mc < 0 then return false end
            local mods = {}
            for _ = 1, mc do
                if pos + 7 > n then return false end
                local mid = buf:sub(pos, pos + 3)
                local vt = string.unpack('l', buf, pos + 4)
                pos = pos + 8
                local level = nil
                if has_level then
                    level = string.unpack('l', buf, pos)
                    pos = pos + 8
                end
                local value
                if vt == 0 then
                    value = string.unpack('l', buf, pos)
                    pos = pos + 4
                elseif vt == 1 or vt == 2 then
                    value = w3xparser.bin2float(buf:sub(pos, pos + 3))
                    pos = pos + 4
                elseif vt == 3 then
                    local z = buf:find('\0', pos, true)
                    if not z then return false end
                    value = buf:sub(pos, z - 1)
                    pos = z + 1
                else
                    return false
                end
                pos = pos + 4
                mods[#mods + 1] = { id = mid, vt = vt, level = level, value = value }
            end
            out[#out + 1] = { parent = parent, name = name, mods = mods }
        end
    end
    return pos == n + 1
end

local function val(m)
    if m.vt == 3 then
        local s = m.value
        if #s > 120 then s = s:sub(1, 120) .. '...' end
        return string.format('%q', s)
    elseif m.vt == 0 then
        return tostring(m.value)
    else
        return string.format('%.3f', m.value)
    end
end

local function main()
    local map = abs(command[2])
    local name = command[3]
    local logfile = abs(command[4])
    local filter = command[5]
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
            local objs = {}
            local ok = parse(buf, false, objs)
            if not ok then
                objs = {}
                ok = parse(buf, true, objs)
            end
            lines[#lines + 1] = string.format('ok=%s objects=%d', tostring(ok), #objs)
            local shown = 0
            for _, o in ipairs(objs) do
                local map_name, model
                for _, m in ipairs(o.mods) do
                    if m.id == 'unam' then map_name = m.value end
                    if m.id == 'umdl' then model = m.value end
                end
                local hit = true
                if filter and #filter > 0 then
                    hit = (map_name and map_name:find(filter, 1, true)) or false
                end
                if hit then
                    shown = shown + 1
                    lines[#lines + 1] = string.format('=== %s parent=%s', o.name, o.parent)
                    for _, m in ipairs(o.mods) do
                        local tag = m.level and string.format('[%d]', m.level) or ''
                        lines[#lines + 1] = string.format('  %s%s(%d) = %s', m.id, tag, m.vt, val(m))
                    end
                end
            end
            lines[#lines + 1] = string.format('matched=%d', shown)
        end
    end
    local f = assert(io.open(logfile:string(), 'wb'))
    f:write(table.concat(lines, '\r\n'))
    f:close()
end

return function()
    local ok, err = xpcall(main, debug.traceback)
    if not ok then
        local logfile = abs(command[4])
        local f = io.open(logfile:string(), 'wb')
        if f then
            f:write('ERROR: ' .. tostring(err))
            f:close()
        end
    end
end

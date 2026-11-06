local fs = require 'bee.filesystem'
local stormlib = require 'ffi.stormlib'
local base = require 'backend.base_path'
local command = require 'backend.command'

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

return function()
    local map = abs(command[2])
    local name = command[3]
    local src = abs(command[4])
    local logfile = abs(command[5])

    local lines = {}
    local a = stormlib.open(map, false)
    if not a then
        lines[1] = 'OPEN_FAILED'
    else
        if a:has_file(name) then
            a:remove_file(name)
            lines[#lines + 1] = 'removed=' .. name
        end
        local ok = a:add_file(name, src)
        lines[#lines + 1] = 'add=' .. name .. ':' .. tostring(ok)
        lines[#lines + 1] = 'has=' .. tostring(a:has_file(name))
        a:close()
    end

    if logfile then
        local f = assert(io.open(logfile:string(), 'wb'))
        f:write(table.concat(lines, '\r\n'))
        f:close()
    end
end

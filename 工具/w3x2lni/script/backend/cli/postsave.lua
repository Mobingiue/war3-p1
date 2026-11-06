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
    local jfile = abs(command[3])
    local logfile = abs(command[4])

    local lines = {}
    local a = stormlib.open(map, false)
    if not a then
        lines[1] = 'OPEN_FAILED'
    else
        if a:has_file '(attributes)' then
            a:remove_file '(attributes)'
            lines[#lines+1] = 'removed=(attributes)'
        end
        if a:has_file 'war3map.j' then
            a:remove_file 'war3map.j'
            lines[#lines+1] = 'removed=war3map.j'
        end
        local ok = a:add_file('war3map.j', jfile)
        lines[#lines+1] = 'add=war3map.j:' .. tostring(ok)
        lines[#lines+1] = 'has_j=' .. tostring(a:has_file 'war3map.j')
        a:close()
    end

    if logfile then
        local f = assert(io.open(logfile:string(), 'wb'))
        f:write(table.concat(lines, '\r\n'))
        f:close()
    end
end

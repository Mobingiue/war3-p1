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
    local out = abs(command[3])
    local lines = {}

    local a = stormlib.open(map, true)
    if not a then
        lines[1] = 'OPEN_FAILED'
    else
        local list = a:load_file '(listfile)' or ''
        local seen = {}
        local rows = {}
        for name in list:gmatch '[^\r\n]+' do
            if not seen[name] then
                seen[name] = true
                local f = a:open_file(name)
                if f then
                    rows[#rows+1] = name .. '=' .. tostring(f:size())
                    f:close()
                end
            end
        end
        table.sort(rows)
        for _, r in ipairs(rows) do
            lines[#lines+1] = r
        end
        lines[#lines+1] = 'total=' .. a:number_of_files()
        a:close()
    end

    local f = assert(io.open(out:string(), 'wb'))
    f:write(table.concat(lines, '\r\n'))
    f:close()
end

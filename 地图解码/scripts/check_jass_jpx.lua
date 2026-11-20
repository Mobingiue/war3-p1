local w2lroot = [[C:\Users\Mobingiue\Desktop\war3_p1\工具\w3x2lni]]
package.path = w2lroot .. [[\script\core\?.lua;]] .. w2lroot .. [[\script\?.lua;]] .. package.path
package.cpath = w2lroot .. [[\bin\?.dll;]] .. package.cpath
local parser = require 'parser.init'

local function readf(p)
    local f = assert(io.open(p, 'rb'))
    local s = f:read('*a')
    f:close()
    assert(s:sub(1, 3) ~= '\239\187\191', 'UTF-8 BOM is not allowed in engine JASS: ' .. p)
    assert(s:sub(1, 2) ~= '\255\254' and s:sub(1, 2) ~= '\254\255', 'UTF-16 JASS is not supported: ' .. p)
    -- Classic Warcraft rejects native declarations after ordinary functions,
    -- although both pjass and the w3x2lni parser accept that ordering.
    local seen_function = false
    local line_no = 0
    for line in (s .. '\n'):gmatch('([^\n]*)\n') do
        line_no = line_no + 1
        if line:match('^%s*function%s+') or line:match('^%s*constant%s+function%s+') then
            seen_function = true
        end
        if line:match('^%s*native%s+') or line:match('^%s*constant%s+native%s+') then
            assert(not seen_function, 'Native declaration after function definition at ' .. p .. ':' .. line_no)
        end
    end
    return s
end

local common = readf([[C:\Users\Mobingiue\Desktop\war3_p1\工具\w3x2lni\data\enUS-1.27.1\mpq\Scripts\Common.j]])
-- Always check the library extracted from the SAME map being validated.
-- Usage: check_jass_jpx.lua <war3map.j> <freshly extracted scripts/blizzard.j>
local blizzard = readf(assert(arg[2], 'Second argument required: scripts/blizzard.j freshly extracted from the target map'))
local war3map = readf(arg[1])

local option = {}
parser.parser(common, 'common.j', option)
parser.parser(blizzard, 'blizzard.j', option)
local ast, _, errors = parser.parser(war3map, 'war3map.j', option)

local ne, nw = 0, 0
if errors then
    for _, e in ipairs(errors) do
        print(string.format('[%s] %s:%d %s | %s', e.level, e.file, e.line, tostring(e.err), tostring(e.code)))
        if e.level == 'error' then
            ne = ne + 1
        else
            nw = nw + 1
        end
    end
end
print(string.format('RESULT errors=%d warnings=%d', ne, nw))

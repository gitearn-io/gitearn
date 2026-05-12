import {
  Badge,
  Box,
  Flex,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Text,
  useColorModeValue,
} from "@chakra-ui/react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { FaSearch } from "react-icons/fa"

import {
  type ItemPublic,
  ItemsService,
  type UserPublic,
  UsersService,
} from "../../client"

type SearchResult = {
  id: string
  label: string
  description?: string | null
  type: "Page" | "Item" | "User"
  path: string
}

const pages: SearchResult[] = [
  {
    id: "page-dashboard",
    label: "Dashboard",
    description: "Overview",
    type: "Page",
    path: "/",
  },
  {
    id: "page-items",
    label: "Items",
    description: "Items management",
    type: "Page",
    path: "/items",
  },
  {
    id: "page-settings",
    label: "User Settings",
    description: "Account settings",
    type: "Page",
    path: "/settings",
  },
]

const normalize = (value?: string | null) => value?.toLowerCase().trim() ?? ""

const itemToResult = (item: ItemPublic): SearchResult => ({
  id: `item-${item.id}`,
  label: item.title,
  description: item.description,
  type: "Item",
  path: "/items",
})

const userToResult = (user: UserPublic): SearchResult => ({
  id: `user-${user.id}`,
  label: user.full_name || user.email,
  description: user.full_name ? user.email : "User account",
  type: "User",
  path: "/admin",
})

const GlobalSearch = () => {
  const [query, setQuery] = useState("")
  const [isFocused, setIsFocused] = useState(false)
  const queryClient = useQueryClient()
  const currentUser = queryClient.getQueryData<UserPublic>(["currentUser"])
  const bgColor = useColorModeValue("white", "ui.darkSlate")
  const borderColor = useColorModeValue("gray.200", "whiteAlpha.300")
  const hoverBg = useColorModeValue("gray.50", "whiteAlpha.100")
  const mutedColor = useColorModeValue("gray.600", "gray.400")
  const searchTerm = normalize(query)

  const { data: items } = useQuery({
    queryKey: ["items"],
    queryFn: () => ItemsService.readItems({}),
    enabled: isFocused,
  })

  const { data: users } = useQuery({
    queryKey: ["users"],
    queryFn: () => UsersService.readUsers({}),
    enabled: isFocused && Boolean(currentUser?.is_superuser),
  })

  const results = useMemo(() => {
    if (!searchTerm) {
      return []
    }

    const searchablePages = currentUser?.is_superuser
      ? [
          ...pages,
          {
            id: "page-admin",
            label: "Admin",
            description: "User management",
            type: "Page" as const,
            path: "/admin",
          },
        ]
      : pages

    return [
      ...searchablePages,
      ...(items?.data.map(itemToResult) ?? []),
      ...(users?.data.map(userToResult) ?? []),
    ]
      .filter((result) =>
        [result.label, result.description, result.type]
          .map(normalize)
          .some((value) => value.includes(searchTerm)),
      )
      .slice(0, 8)
  }, [currentUser?.is_superuser, items?.data, searchTerm, users?.data])

  const showResults = isFocused && query.length > 0

  return (
    <Box position="relative" w={{ base: "100%", md: "360px" }}>
      <InputGroup>
        <InputLeftElement pointerEvents="none">
          <Icon as={FaSearch} color="ui.dim" />
        </InputLeftElement>
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => window.setTimeout(() => setIsFocused(false), 120)}
          placeholder="Search"
          fontSize={{ base: "sm", md: "inherit" }}
          borderRadius="8px"
        />
      </InputGroup>

      {showResults && (
        <Box
          position="absolute"
          top="calc(100% + 8px)"
          left={0}
          right={0}
          zIndex={20}
          bg={bgColor}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="8px"
          boxShadow="lg"
          overflow="hidden"
        >
          {results.length > 0 ? (
            results.map((result) => (
              <Flex
                as={Link}
                key={result.id}
                to={result.path}
                align="center"
                justify="space-between"
                gap={3}
                p={3}
                _hover={{ bg: hoverBg }}
                onClick={() => setQuery("")}
              >
                <Box minW={0}>
                  <Text fontWeight="medium" noOfLines={1}>
                    {result.label}
                  </Text>
                  {result.description && (
                    <Text color={mutedColor} fontSize="sm" noOfLines={1}>
                      {result.description}
                    </Text>
                  )}
                </Box>
                <Badge colorScheme="teal" flexShrink={0}>
                  {result.type}
                </Badge>
              </Flex>
            ))
          ) : (
            <Text p={3} color={mutedColor}>
              No results found
            </Text>
          )}
        </Box>
      )}
    </Box>
  )
}

export default GlobalSearch
